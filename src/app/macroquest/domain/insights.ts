import { MacroGoals, MacroTotals, MealEntry } from './macroquest.models';
import {
  addMacroTotals,
  emptyMacroTotals,
  getDailyTotals,
  getFoodItemTotals,
  getMealsForDate,
  roundMacroTotals,
} from './nutrition';
import { shiftQuestDate } from './quest-day';

export interface DaySummary extends MacroTotals {
  date: string;
  /** Short name such as "Mon", for chart labels. */
  weekday: string;
  meals: number;
}

export interface FoodSummary extends MacroTotals {
  name: string;
  times: number;
}

export interface InsightsSummary {
  goals: MacroGoals;
  /** Oldest first, ending on `endDate`. Days without meals have zero totals. */
  days: DaySummary[];
  /** Foods of those days, by total calories. */
  topFoodsByCalories: FoodSummary[];
  /** Foods of those days, by total protein. */
  topFoodsByProtein: FoodSummary[];
}

const weekdayFormat = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' });

/** A compact view of the last `days` days of the log, for the agent to build insights from. */
export function summarizeDays(
  meals: MealEntry[],
  goals: MacroGoals,
  endDate: string,
  days = 14,
  topFoods = 8,
): InsightsSummary {
  const dates = Array.from({ length: days }, (_, index) => shiftQuestDate(endDate, index - days + 1));
  const foods = new Map<string, FoodSummary>();

  for (const date of dates) {
    for (const meal of getMealsForDate(meals, date)) {
      for (const item of meal.items) {
        const key = item.name.trim().toLowerCase();
        const food = foods.get(key) ?? { name: item.name.trim(), times: 0, ...emptyMacroTotals() };
        foods.set(key, { ...food, ...addMacroTotals(food, getFoodItemTotals(item)), times: food.times + 1 });
      }
    }
  }

  const foodList = [...foods.values()].map((food) => ({ ...food, ...roundMacroTotals(food) }));
  const top = (key: keyof MacroTotals) =>
    [...foodList].sort((a, b) => b[key] - a[key]).slice(0, topFoods);

  return {
    goals,
    days: dates.map((date) => ({
      date,
      weekday: weekdayFormat.format(new Date(`${date}T12:00:00.000Z`)),
      meals: getMealsForDate(meals, date).length,
      ...getDailyTotals(meals, date),
    })),
    topFoodsByCalories: top('calories'),
    topFoodsByProtein: top('protein'),
  };
}
