import { Component, inject } from '@angular/core';
import { CopilotChat } from '@copilotkit/angular';
import { AuthService } from '../../auth/auth.service';
import { MacroQuestStore } from '../application/macro-quest-store';
import { AccountMenu } from './account-menu';
import { MacroDashboard } from './macro-dashboard';
import { MealTimeline } from './meal-timeline';
import { PresetMenus } from './preset-menus';
import { Insights } from './insights';
import { RecommendedMeals } from './recommended-meals';

@Component({
  selector: 'mq-shell',
  imports: [AccountMenu, MacroDashboard, MealTimeline, PresetMenus, Insights, RecommendedMeals, CopilotChat],
  templateUrl: './macroquest-shell.html',
})
export class MacroQuestShell {
  protected readonly store = inject(MacroQuestStore);
  protected readonly auth = inject(AuthService);

  constructor() {
    // Admins may have changed the menus since the last visit.
    this.store.loadMenus();
  }

  protected clearMealLog(): void {
    if (window.confirm('Delete every meal in your log? This cannot be undone.')) {
      this.store.clearMealLog();
    }
  }
}
