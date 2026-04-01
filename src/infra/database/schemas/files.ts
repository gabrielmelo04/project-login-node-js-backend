import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';
import { uuidv7 } from 'uuidv7';
// ...existing code...
import { user } from './users';

export const providerEnum = pgEnum('file_provider', ['local', 'r2']);

export const file: any = pgTable(
  'files',
  {
    id: varchar('id', { length: 40 })
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    user_id: varchar('user_id', { length: 40 })
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    key_file: varchar('key_file', { length: 255 }).notNull(),
    provider: providerEnum('provider').notNull(),
    mime_type: varchar('mime_type', { length: 50 }).notNull(),
    size_file: integer('size_file').notNull(),
    is_public: boolean('is_public').notNull().default(false),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },

  (table) => ({
    userIdUnique: uniqueIndex('files_user_id_unique').on(table.user_id),
    userIdIdx: index('files_user_id_idx').on(table.user_id),
  }),
);

export const fileRelations = relations(file, ({ one }) => ({
  user: one(user, {
    fields: [file.user_id],
    references: [user.id],
  }),
}));
