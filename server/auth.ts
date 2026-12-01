/**
 * Better Auth with Google sign-in. Users and sessions live in Postgres. The
 * handler is mounted at /api/auth/* in index.ts.
 *
 * Roles: each user has a `role` column (user, admin, super_admin). Emails in
 * SUPER_ADMIN_EMAILS are always Super Admin, whatever the column says.
 */
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import type { MiddlewareHandler } from 'hono';
import { hasRole, isRole, type Role } from '../contracts/roles';
import { authSecret, authUrl, googleClientId, googleClientSecret, superAdminEmails } from './config';
import { db } from './db/client';
import * as schema from './db/schema';

export const auth = betterAuth({
  baseURL: authUrl,
  basePath: '/api/auth',
  secret: authSecret,
  trustedOrigins: [authUrl],
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  user: {
    additionalFields: {
      // Never accepted from the client; only the users API changes it.
      role: { type: 'string', required: false, defaultValue: 'user', input: false },
    },
  },
  socialProviders: {
    google: {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      prompt: 'select_account',
    },
  },
});

export type AuthUser = typeof auth.$Infer.Session.user;
export type AuthVariables = { user: AuthUser; role: Role };

export function isLockedSuperAdmin(email: string): boolean {
  return superAdminEmails.has(email.toLowerCase());
}

/** The role that applies: SUPER_ADMIN_EMAILS first, then the stored role. */
export function effectiveRole(user: { email: string; role?: unknown }): Role {
  if (isLockedSuperAdmin(user.email)) return 'super_admin';
  return isRole(user.role) ? user.role : 'user';
}

/** Rejects the request with 401 unless it carries a valid session cookie. */
export const requireUser: MiddlewareHandler<{ Variables: AuthVariables }> = async (c, next) => {
  const result = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!result) return c.json({ error: 'Sign in required.' }, 401);
  c.set('user', result.user);
  c.set('role', effectiveRole(result.user));
  await next();
};

/** Use after `requireUser`. Rejects with 403 unless the user has at least `minimum`. */
export function requireRole(minimum: Role): MiddlewareHandler<{ Variables: AuthVariables }> {
  return async (c, next) => {
    if (!hasRole(c.get('role'), minimum)) return c.json({ error: 'Not allowed.' }, 403);
    await next();
  };
}
