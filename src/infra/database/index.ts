import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { env } from '../../env';
import { schema } from './schemas/index';

const databaseUrl =
  env.NODE_ENV === 'test' && process.env.DATABASE_URL_TEST
    ? process.env.DATABASE_URL_TEST
    : env.DATABASE_URL;

export const pg = postgres(databaseUrl);
export const db = drizzle(pg, { schema });
