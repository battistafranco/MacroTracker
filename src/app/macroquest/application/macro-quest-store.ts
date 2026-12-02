import { MealAnalysisActivity, mealAnalysisActivityContent, mealAnalysisActivityType } from '../ui/meal-analysis-activity';
import { MealDraftConfirmation } from '../ui/meal-draft-confirmation';
import { MenuDraftConfirmation } from '../ui/menu-draft-confirmation';
import z from 'zod';
import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Service, computed, inject, signal } from '@angular/core';
import { connectAgentContext, registerFrontendTool, registerHumanInTheLoop, registerRenderActivityMessage, type AttachmentsConfig } from '@copilotkit/angular';
import { Observable, Subject, tap } from 'rxjs';
import { AuthService } from '../../auth/auth.service';
import { MealDraft, mealDraftSchema } from '../../../../contracts/meal-draft-schema';
import {
  FoodItemEdit,
  MacroGoals,
  MacroQuestState,
  MealEntry,
  ServingChange,
} from '../domain/macroquest.models';
import { summarizeDays } from '../domain/insights';
import { createMeal } from '../domain/meal.factory';
import { menuToMealDraft, presetMenuSource } from '../domain/preset-menu';
import { MenuDraft, PresetMenu, menuDraftSchema } from '../../../../contracts/menu-schema';
import {
  clamp,
  getDailyTotals,
  getMacroScore,
  getMealsForDate,
  getQuestProgress,
  getRemainingMacros,
} from '../domain/nutrition';
import { formatQuestDay, questDate, shiftQuestDate } from '../domain/quest-day';
import { MealLogApi } from './meal-log-api';
import { MenusApi } from './menus-api';

/** Edits like typing servings are saved once they pause for this long. */
const saveDelayMs = 400;

const initialState: MacroQuestState = {
  activeDate: new Date().toISOString().slice(0, 10),
  selectedMealId: '',
  goals: {
    calories: 2100,
    protein: 150,
    carbs: 210,
    fat: 70,
  },
  meals: [],
  analysisStatus: 'idle',
};

/**
 * The meal log. One writable signal holds the state. Everything the screen
 * reads is derived from it. Every change to a meal is saved to the server.
 */
@Service()
export class MacroQuestStore {
  private readonly api = inject(MealLogApi);
  private readonly menusApi = inject(MenusApi);
  private readonly menuList = signal<PresetMenu[]>([]);
  private readonly state = signal(initialState);
  private readonly pendingSaves = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly syncErrorMessage = signal('');
  private readonly createdMenus = new Subject<PresetMenu>();

  /** Shown to the user when the server could not load or save the log. */
  readonly syncError = this.syncErrorMessage.asReadonly();

  // state slices
  readonly activeDate = computed(() => this.state().activeDate);
  readonly selectedMealId = computed(() => this.state().selectedMealId);
  readonly goals = computed(() => this.state().goals);
  readonly meals = computed(() => this.state().meals);

  // computeds
  readonly activeMeals = computed(() => getMealsForDate(this.meals(), this.activeDate()));
  readonly selectedMeal = computed(() =>
    this.meals().find((meal) => meal.id === this.selectedMealId()),
  );
  readonly dailyTotals = computed(() => getDailyTotals(this.meals(), this.activeDate()));
  readonly remaining = computed(() => getRemainingMacros(this.goals(), this.dailyTotals()));
  readonly questProgress = computed(() => getQuestProgress(this.goals(), this.dailyTotals()));
  readonly macroScore = computed(() => getMacroScore(this.goals(), this.dailyTotals()));
  readonly dayLabel = computed(() => formatQuestDay(this.activeDate()));
  readonly canGoNextDay = computed(() => this.activeDate() < questDate());
  /** The last 14 days up to today, for the generated insights. */
  readonly insightsSummary = computed(() => summarizeDays(this.meals(), this.goals(), questDate()));

  /** Active preset menus, for one-click adding. */
  readonly menus = this.menuList.asReadonly();

  /** Emits each menu created from the chat. */
  readonly menuCreated = this.createdMenus.asObservable();

  readonly mealPhotoAttachments = {
    enabled: true,
    accept: 'image/png,image/jpeg,image/webp',
    // Full-resolution phone photos can be close to 10MB.
    maxSize: 12 * 1024 * 1024,
  } satisfies AttachmentsConfig;

  constructor() {
    connectAgentContext(() => ({
      description: 'This contains the meals, the goals, the selected meal, and the active date.',
      value: JSON.stringify(this.state()),
    }));

    registerFrontendTool({
      name: 'show_previous_day',
      description: 'Switch to the previous day',
      parameters: z.object({}),
      handler: async () => this.showPreviousDay(),
    });

    registerFrontendTool({
      name: 'show_next_day',
      description: 'Switch to the next day',
      parameters: z.object({}),
      handler: async () => this.showNextDay(),
    });

    registerHumanInTheLoop({
      name: 'add_meal_to_log',
      description: 'Add the meal to the meal log.',
      parameters: mealDraftSchema,
      component: MealDraftConfirmation,
    });

    // The server checks the role too. The store is created after sign-in, so the role is known.
    if (inject(AuthService).isAdmin()) {
      registerHumanInTheLoop({
        name: 'create_menu',
        description:
          'Create a preset menu that every user can pick from. Use it only when the user asks to create or save a menu; to log something they ate, use add_meal_to_log. Calories, protein, carbs, and fat are per serving. Estimate values the user does not give. The user reviews the menu and confirms it before it is saved. Do not say it was created unless the result has accepted: true.',
        parameters: menuDraftSchema,
        component: MenuDraftConfirmation,
      });
    }

    registerRenderActivityMessage({
      activityType: mealAnalysisActivityType,
      content: mealAnalysisActivityContent,
      component: MealAnalysisActivity,
    });

    this.api.list().subscribe({
      next: (meals) => this.applyMealLog(meals),
      error: (error) => this.handleSyncError(error, 'Could not load your meal log. Refresh to try again.'),
    });

    // Send edits that are still waiting before the page goes away.
    const flush = () => this.flushSaves();
    window.addEventListener('pagehide', flush);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('pagehide', flush));
  }

  showPreviousDay(): void {
    this.showDay(shiftQuestDate(this.activeDate(), -1));
  }

  showNextDay(): void {
    const next = shiftQuestDate(this.activeDate(), 1);
    if (next > questDate()) return;
    this.showDay(next);
  }

  /** Reloads the preset menus (they can change while the app is open). */
  loadMenus(): void {
    this.menusApi.list().subscribe({
      next: (menus) => this.menuList.set(menus),
      error: (error) => this.handleSyncError(error, 'Could not load the menus. Refresh to try again.'),
    });
  }

  /** Adds a preset menu to today's log as a draft and selects it. */
  addMenuToLog(menu: PresetMenu): MealEntry {
    return this.applyMealDraft(menuToMealDraft(menu), presetMenuSource);
  }

  /** Creates an active preset menu (admins only) and refreshes the list. */
  createMenu(draft: MenuDraft): Observable<PresetMenu> {
    return this.menusApi.create({ ...draft, active: true }).pipe(
      tap((menu) => {
        this.loadMenus();
        this.createdMenus.next(menu);
      }),
    );
  }

  applyMealDraft(input: MealDraft, source?: string): MealEntry {
    const meal = createMeal(input, source);
    this.patchState({
      meals: [meal, ...this.meals()],
      selectedMealId: meal.id,
      activeDate: meal.capturedAt.slice(0, 10),
      analysisStatus: 'ready',
    });
    this.saveMeal(meal.id, 0);
    return meal;
  }

  renameMeal(mealId: string, title: string): void {
    this.patchState({
      meals: this.meals().map((meal) => (meal.id === mealId ? { ...meal, title } : meal)),
    });
    this.saveMeal(mealId);
  }

  updateFoodItem({ mealId, itemId, name, calories, protein, carbs, fat }: FoodItemEdit): void {
    this.patchState({
      meals: this.meals().map((meal) =>
        meal.id !== mealId
          ? meal
          : {
              ...meal,
              items: meal.items.map((item) => {
                if (item.id !== itemId) return item;
                return {
                  ...item,
                  ...(name !== undefined ? { name } : {}),
                  ...(calories !== undefined ? { calories: Math.max(0, calories) } : {}),
                  ...(protein !== undefined ? { protein: Math.max(0, protein) } : {}),
                  ...(carbs !== undefined ? { carbs: Math.max(0, carbs) } : {}),
                  ...(fat !== undefined ? { fat: Math.max(0, fat) } : {}),
                };
              }),
            },
      ),
    });
    this.saveMeal(mealId);
  }

  updateServings({ mealId, itemId, servings }: ServingChange): void {
    const safeServings = clamp(Number(servings) || 1, 0.1, 6);
    this.patchState({
      meals: this.meals().map((meal) =>
        meal.id !== mealId
          ? meal
          : {
              ...meal,
              items: meal.items.map((item) =>
                item.id === itemId ? { ...item, servings: safeServings } : item,
              ),
            },
      ),
    });
    this.saveMeal(mealId);
  }

  confirmMeal(mealId: string): void {
    this.patchState({
      meals: this.meals().map((meal) =>
        meal.id === mealId ? { ...meal, status: 'confirmed' } : meal,
      ),
      selectedMealId: mealId,
    });
    this.saveMeal(mealId, 0);
  }

  selectMeal(mealId: string): void {
    this.patchState({ selectedMealId: mealId });
  }

  setGoals(goals: Partial<MacroGoals>): void {
    this.patchState({
      goals: {
        ...this.goals(),
        ...goals,
      },
    });
  }

  /** Deletes every meal in the signed-in user's log. */
  clearMealLog(): void {
    this.pendingSaves.forEach((timer) => clearTimeout(timer));
    this.pendingSaves.clear();
    this.patchState({
      meals: [],
      selectedMealId: '',
      activeDate: questDate(),
      analysisStatus: 'idle',
    });
    this.api.clear().subscribe({
      error: (error) => this.handleSyncError(error, 'Could not clear your meal log. Try again.'),
    });
  }

  private applyMealLog(meals: MealEntry[]): void {
    const today = questDate();
    const firstToday = meals.find((meal) => meal.capturedAt.slice(0, 10) === today);
    this.patchState({
      meals,
      activeDate: today,
      selectedMealId: firstToday?.id ?? '',
      analysisStatus: 'ready',
    });
  }

  private showDay(activeDate: string): void {
    const firstMeal = this.meals().find((meal) => meal.capturedAt.slice(0, 10) === activeDate);
    this.patchState({
      activeDate,
      selectedMealId: firstMeal?.id ?? '',
    });
  }

  /** Saves the meal's current state after `delayMs`; newer edits restart the wait. */
  private saveMeal(mealId: string, delayMs = saveDelayMs): void {
    clearTimeout(this.pendingSaves.get(mealId));
    this.pendingSaves.set(
      mealId,
      setTimeout(() => this.sendMeal(mealId), delayMs),
    );
  }

  private flushSaves(): void {
    for (const [mealId, timer] of this.pendingSaves) {
      clearTimeout(timer);
      const meal = this.meals().find((entry) => entry.id === mealId);
      if (meal) this.api.saveOnExit(meal);
    }
    this.pendingSaves.clear();
  }

  private sendMeal(mealId: string): void {
    this.pendingSaves.delete(mealId);
    const meal = this.meals().find((entry) => entry.id === mealId);
    if (!meal) return;
    this.api.save(meal).subscribe({
      next: () => this.syncErrorMessage.set(''),
      error: (error) => this.handleSyncError(error, 'Could not save your last change. Try again.'),
    });
  }

  private handleSyncError(error: unknown, message: string): void {
    if (error instanceof HttpErrorResponse && error.status === 401) {
      // The session expired. Reloading shows the sign-in screen.
      window.location.assign('/');
      return;
    }
    console.error(error);
    this.syncErrorMessage.set(message);
  }

  private patchState(patch: Partial<MacroQuestState>): void {
    this.state.update((state) => ({ ...state, ...patch }));
  }
}
