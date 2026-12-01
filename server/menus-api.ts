/**
 * Preset menus. Every signed-in user can list the active ones; admins can see
 * inactive ones too and create, edit, or delete them.
 */
import { randomUUID } from 'node:crypto';
import { asc, eq, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { menuInputSchema } from '../contracts/menu-schema';
import { hasRole } from '../contracts/roles';
import { requireRole, requireUser, type AuthVariables } from './auth';
import { db } from './db/client';
import { menu } from './db/schema';

export const menusApi = new Hono<{ Variables: AuthVariables }>();

const columns = {
  id: menu.id,
  name: menu.name,
  description: menu.description,
  active: menu.active,
  items: menu.items,
};

menusApi.use('*', requireUser);

menusApi.get('/', async (c) => {
  const includeInactive = c.req.query('all') === '1' && hasRole(c.get('role'), 'admin');
  const rows = await db
    .select(columns)
    .from(menu)
    .where(includeInactive ? undefined : eq(menu.active, true))
    .orderBy(asc(menu.name));
  return c.json(rows);
});

menusApi.post('/', requireRole('admin'), async (c) => {
  const parsed = menuInputSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Invalid menu.' }, 400);

  const [created] = await db
    .insert(menu)
    .values({ id: randomUUID(), ...parsed.data })
    .returning(columns);
  return c.json(created, 201);
});

menusApi.put('/:id', requireRole('admin'), async (c) => {
  const parsed = menuInputSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Invalid menu.' }, 400);

  const [updated] = await db
    .update(menu)
    .set({ ...parsed.data, updatedAt: sql`now()` })
    .where(eq(menu.id, c.req.param('id')))
    .returning(columns);
  if (!updated) return c.json({ error: 'Menu not found.' }, 404);
  return c.json(updated);
});

menusApi.delete('/:id', requireRole('admin'), async (c) => {
  await db.delete(menu).where(eq(menu.id, c.req.param('id')));
  return c.body(null, 204);
});
