/**
 * `/api/me` for the signed-in user, and user management for Super Admins:
 * list users and change their role.
 */
import { asc, eq, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { isRole } from '../contracts/roles';
import { effectiveRole, isLockedSuperAdmin, requireRole, requireUser, type AuthVariables } from './auth';
import { db } from './db/client';
import { user } from './db/schema';

export const meApi = new Hono<{ Variables: AuthVariables }>();

meApi.get('/', requireUser, (c) => {
  const { name, email, image } = c.get('user');
  return c.json({ name, email, image, role: c.get('role') });
});

export const usersApi = new Hono<{ Variables: AuthVariables }>();

usersApi.use('*', requireUser, requireRole('super_admin'));

usersApi.get('/', async (c) => {
  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    })
    .from(user)
    .orderBy(asc(user.name));

  return c.json(
    rows.map((row) => ({
      ...row,
      role: effectiveRole(row),
      locked: isLockedSuperAdmin(row.email),
    })),
  );
});

usersApi.put('/:id/role', async (c) => {
  const body = (await c.req.json().catch(() => null)) as { role?: unknown } | null;
  if (!isRole(body?.role)) return c.json({ error: 'Invalid role.' }, 400);

  const id = c.req.param('id');
  if (id === c.get('user').id) return c.json({ error: 'You cannot change your own role.' }, 400);

  const [target] = await db.select({ email: user.email }).from(user).where(eq(user.id, id));
  if (!target) return c.json({ error: 'User not found.' }, 404);
  if (isLockedSuperAdmin(target.email)) {
    return c.json({ error: 'This user is Super Admin through SUPER_ADMIN_EMAILS.' }, 400);
  }

  await db.update(user).set({ role: body.role, updatedAt: sql`now()` }).where(eq(user.id, id));
  return c.body(null, 204);
});
