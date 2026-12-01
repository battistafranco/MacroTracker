import { MealDraft } from '../../../../contracts/meal-draft-schema';
import { MenuInput, PresetMenu } from '../../../../contracts/menu-schema';
import { MacroTotals } from './macroquest.models';
import { roundMacroTotals } from './nutrition';

export const presetMenuSource = 'Preset menu';

/** A preset menu as a meal draft, ready to add to the log. */
export function menuToMealDraft(menu: PresetMenu): MealDraft {
  return {
    title: menu.name,
    notes: menu.description,
    items: menu.items.map((item) => ({ ...item, confidence: 1 })),
  };
}

export function getMenuTotals(menu: Pick<MenuInput, 'items'>): MacroTotals {
  return roundMacroTotals(
    menu.items.reduce(
      (totals, item) => ({
        calories: totals.calories + item.calories * item.servings,
        protein: totals.protein + item.protein * item.servings,
        carbs: totals.carbs + item.carbs * item.servings,
        fat: totals.fat + item.fat * item.servings,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    ),
  );
}
