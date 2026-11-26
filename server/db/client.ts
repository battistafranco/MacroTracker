import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { databaseUrl } from '../config';
import * as schema from './schema';

const sql = postgres(databaseUrl, { max: 5 });

export const db = drizzle(sql, { schema });
