import z from 'zod';

export const menuItemSchema = z.object({
  name: z.string().trim().min(1).max(200),
  servingLabel: z.string().trim().min(1).max(200),
  servings: z.number().positive().max(20),
  calories: z.number().nonnegative().max(10000),
  protein: z.number().nonnegative().max(1000),
  carbs: z.number().nonnegative().max(1000),
  fat: z.number().nonnegative().max(1000),
});

/** What an admin sends to create or update a preset menu. */
export const menuInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500),
  active: z.boolean(),
  items: z.array(menuItemSchema).min(1).max(20),
});

/** A new menu as the agent proposes it; it is created active. */
export const menuDraftSchema = menuInputSchema.omit({ active: true });

export type MenuItem = z.infer<typeof menuItemSchema>;
export type MenuInput = z.infer<typeof menuInputSchema>;
export type MenuDraft = z.infer<typeof menuDraftSchema>;

/** A preset menu as the API returns it. */
export interface PresetMenu extends MenuInput {
  id: string;
}
