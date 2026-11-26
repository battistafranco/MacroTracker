import z from 'zod';

/** A saved meal, as the meals API stores and returns it. */
export const mealEntrySchema = z.object({
  id: z.string().min(1).max(100),
  title: z.string().min(1).max(200),
  source: z.string().max(100),
  capturedAt: z.iso.datetime(),
  status: z.enum(['draft', 'confirmed']),
  notes: z.string().max(2000),
  items: z
    .array(
      z.object({
        id: z.string().min(1).max(100),
        name: z.string().min(1).max(200),
        servingLabel: z.string().max(200),
        servings: z.number().positive(),
        calories: z.number().nonnegative(),
        protein: z.number().nonnegative(),
        carbs: z.number().nonnegative(),
        fat: z.number().nonnegative(),
        confidence: z.number().min(0).max(1),
      }),
    )
    .max(50),
});

export type MealEntryPayload = z.infer<typeof mealEntrySchema>;
