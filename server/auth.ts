/**
 * Better Auth with Google sign-in. Users and sessions live in Postgres. The
 * handler is mounted at /api/auth/* in index.ts.
 */
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import type { MiddlewareHandler } from 'hono';
import { authSecret, authUrl, googleClientId, googleClientSecret } from './config';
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
  socialProviders: {
    google: {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      prompt: 'select_account',
    },
  },
});

export type AuthUser = typeof auth.$Infer.Session.user;
export type AuthVariables = { user: AuthUser };

/** Rejects the request with 401 unless it carries a valid session cookie. */
export const requireUser: MiddlewareHandler<{ Variables: AuthVariables }> = async (c, next) => {
  const result = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!result) return c.json({ error: 'Sign in required.' }, 401);
  c.set('user', result.user);
  await next();
};
