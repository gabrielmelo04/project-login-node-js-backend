import { relations } from 'drizzle-orm';
import { boolean, index, pgTable, text, timestamp, varchar } from 'drizzle-orm/pg-core';
import { uuidv7 } from 'uuidv7';
import { user } from './users';

export const session = pgTable(
  'sessions',
  {
    id: varchar('id', { length: 40 })
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    user_id: varchar('user_id', { length: 40 })
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    token_hash: varchar('token_hash', { length: 100 }).notNull(),
    expire_at: timestamp('expire_at', { withTimezone: true }).notNull(),
    revoked: boolean('revoked').notNull().default(false), // para invalidar sessões sem deletar o registro
    replaced_by_token: varchar('replaced_by_token', { length: 100 }),
    ip_address: varchar('ip_address', { length: 45 }), // IPv6 max length
    user_agent: text('user_agent'),
    last_used_at: timestamp('last_used_at', { withTimezone: true }).defaultNow(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },

  (table) => ({
    userIdIdx: index('sessions_user_id_idx').on(table.user_id),
  }),
);

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.user_id],
    references: [user.id],
  }),
}));
