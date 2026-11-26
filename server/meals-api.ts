/**
 * The signed-in user's meal log: list, save one meal, or clear the log.
 * Every query is scoped to the session's user id.
 */
import { and, desc, eq, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { mealEntrySchema } from '../contracts/meal-entry-schema';
import { requireUser, type AuthVariables } from './auth';
import { db } from './db/client';
import { meal } from './db/schema';

export const mealsApi = new Hono<{ Variables: AuthVariables }>();

mealsApi.use('*', requireUser);

mealsApi.get('/', async (c) => {
  const rows = await db
    .select({
      id: meal.id,
      title: meal.title,
      source: meal.source,
      capturedAt: meal.capturedAt,
      status: meal.status,
      notes: meal.notes,
      items: meal.items,
    })
    .from(meal)
    .where(eq(meal.userId, c.get('user').id))
    .orderBy(desc(meal.capturedAt));

  return c.json(rows.map((row) => ({ ...row, capturedAt: new Date(row.capturedAt).toISOString() })));
});

mealsApi.put('/:id', async (c) => {
  const parsed = mealEntrySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success || parsed.data.id !== c.req.param('id')) {
    return c.json({ error: 'Invalid meal.' }, 400);
  }

  const userId = c.get('user').id;
  const { id, ...fields } = parsed.data;
  const saved = await db
    .insert(meal)
    .values({ id, userId, ...fields })
    .onConflictDoUpdate({
      target: meal.id,
      set: { ...fields, updatedAt: sql`now()` },
      // Never overwrite a meal that belongs to someone else.
      setWhere: eq(meal.userId, userId),
    })
    .returning({ id: meal.id });

  if (saved.length === 0) return c.json({ error: 'Meal not found.' }, 404);
  return c.body(null, 204);
});

mealsApi.delete('/:id', async (c) => {
  await db
    .delete(meal)
    .where(and(eq(meal.id, c.req.param('id')), eq(meal.userId, c.get('user').id)));
  return c.body(null, 204);
});

mealsApi.delete('/', async (c) => {
  await db.delete(meal).where(eq(meal.userId, c.get('user').id));
  return c.body(null, 204);
});
