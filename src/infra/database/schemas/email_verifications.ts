import { relations } from 'drizzle-orm';
import { boolean, char, index, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';
import { uuidv7 } from 'uuidv7';
import { account } from './accounts';

export const email_verification = pgTable(
  'email_verifications',
  {
    id: varchar('id', { length: 40 })
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    account_id: varchar('account_id', { length: 40 })
      .notNull()
      .references(() => account.id, { onDelete: 'cascade' }),
    code: char('code', { length: 6 }).notNull(),
    used: boolean('used').default(false).notNull(),
    expire_at: timestamp('expire_at', { withTimezone: true }).notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdIdx: index('email_verifications_account_id_idx').on(table.account_id),
  }),
);

export const email_verificationsRelations = relations(email_verification, ({ one }) => ({
  account: one(account, {
    fields: [email_verification.account_id],
    references: [account.id],
  }),
}));
