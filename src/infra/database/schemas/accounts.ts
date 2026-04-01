import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';
import { uuidv7 } from 'uuidv7';
import { email_verification } from './email_verifications';
import { user } from './users';

export const accountProviderEnum = pgEnum('account_provider', ['local', 'google']);

export const account = pgTable(
  'accounts',
  {
    id: varchar('id', { length: 40 })
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    user_id: varchar('user_id', { length: 40 })
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    provider: accountProviderEnum('provider').notNull(),
    provider_account_id: varchar('provider_account_id', { length: 255 }).notNull(), // google_id ou o email
    password_hash: varchar('password_hash', { length: 255 }), // só para provider local
    email_verified: boolean('email_verified').notNull().default(false),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountsUserIdIdx: index('accounts_user_id_idx').on(table.user_id),
    accountsProviderProviderAccountIdUnique: uniqueIndex(
      'accounts_provider_provider_account_id_unique',
    ).on(table.provider, table.provider_account_id),
  }), // índices para otimizar consultas por user_id e para garantir unicidade de provider + provider_account_id
);

export const accountRelations = relations(account, ({ one, many }) => ({
  user: one(user, {
    fields: [account.user_id],
    references: [user.id],
  }),
  emailVerifications: many(email_verification),
}));
