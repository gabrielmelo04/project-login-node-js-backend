import { relations } from 'drizzle-orm';
import { pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';
import { uuidv7 } from 'uuidv7';
import { account } from './accounts';
import { file } from './files';
import { session } from './sessions';

export const user = pgTable('users', {
  id: varchar('id', { length: 40 })
    .primaryKey()
    .$defaultFn(() => uuidv7()),
  name: varchar('name', { length: 100 }).notNull(),
  email: varchar('email', { length: 200 }).notNull().unique(),
  profile_file_id: varchar('profile_file_id', { length: 40 }).references(() => file.id, {
    onDelete: 'set null',
  }),
  created_at: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const usersRelations = relations(user, ({ one, many }) => ({
  accounts: many(account),
  sessions: many(session),
  profileFile: one(file, {
    fields: [user.profile_file_id],
    references: [file.id],
  }),
}));
