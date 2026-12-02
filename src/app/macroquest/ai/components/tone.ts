import z from 'zod3';

/** Colors of the dashboard macro cards. */
export const toneSchema = z
  .enum(['calories', 'protein', 'carbs', 'fat', 'neutral'])
  .describe('Color: the macro it is about, or neutral.');
export type Tone = z.infer<typeof toneSchema>;
