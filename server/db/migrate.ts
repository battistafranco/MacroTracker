/**
 * Applies pending migrations from server/db/migrations. Runs before the
 * server starts in production (`pnpm start`), and is safe to run repeatedly.
 */
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

const url = process.env.DATABASE_URL?.trim();
if (!url) throw new Error('DATABASE_URL is required (see "Sign-in and database" in README.md).');

const sql = postgres(url, { max: 1 });
migrate(drizzle(sql), { migrationsFolder: 'server/db/migrations' })
  .then(() => console.log('Database migrations are up to date.'))
  .finally(() => sql.end());
