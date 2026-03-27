import type { Config } from 'drizzle-kit';
import { env } from './src/env';

export default {
  dbCredentials: {
    url: env.DATABASE_URL,
  },
  dialect: 'postgresql',
  schema: 'src/infra/database/schemas/**/*.ts',
  out: 'src/infra/database/migrations',
} satisfies Config;
