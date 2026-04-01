import { relations } from 'drizzle-orm';
import { boolean, char, index, pgEnum, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';
import { uuidv7 } from 'uuidv7';
import { account } from './accounts';

export const emailVerificationModeEnum = pgEnum('email_verification_mode', ['VE', 'VP']); // VE = Verification Email (envio do código para o email), VP = Verification Password (verificação do código para reset de senha)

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
    mode: emailVerificationModeEnum('mode').notNull(),
    used: boolean('used').default(false).notNull(),
    expire_at: timestamp('expire_at', { withTimezone: true }).notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdIdx: index('email_verifications_account_id_idx').on(table.account_id),
    modeIdx: index('email_verifications_mode_idx').on(table.mode),
  }),
);

export const email_verificationsRelations = relations(email_verification, ({ one }) => ({
  account: one(account, {
    fields: [email_verification.account_id],
    references: [account.id],
  }),
}));
