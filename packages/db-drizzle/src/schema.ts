import { sql } from 'drizzle-orm'
import {
  index,
  integer,
  pgPolicy,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

export const logs = pgTable('logs', {
  id: serial().primaryKey().notNull(),
  created_at: timestamp({ withTimezone: true, mode: 'string' }).defaultNow(),
  message: text().notNull(),
})

/**
 * Game of Life patterns. Rows with no `owner_id` are the shared library
 * (seeded by the migration, identified by `slug`); every other row belongs to
 * the user in `owner_id`. Kept in sync by hand with
 * apps/supabase/migrations/20261211000000_create_patterns_table.sql.
 */
export const patterns = pgTable(
  'patterns',
  {
    id: uuid().primaryKey().defaultRandom().notNull(),
    /** References auth.users(id); null for the shared library. */
    owner_id: uuid(),
    /** Stable id for library patterns, so the seed can be re-run safely. */
    slug: text().unique(),
    name: text().notNull(),
    description: text(),
    /** Spaceship, Oscillator, Gun, Methuselah, Still life, or Other. */
    kind: text().notNull().default('Other'),
    rle: text().notNull(),
    rule: text().notNull().default('B3/S23'),
    width: integer().notNull(),
    height: integer().notNull(),
    population: integer().notNull(),
    created_at: timestamp({ withTimezone: true, mode: 'string' }).defaultNow().notNull(),
    updated_at: timestamp({ withTimezone: true, mode: 'string' }).defaultNow().notNull(),
  },
  (table) => [
    index('patterns_owner_id_idx').on(table.owner_id),
    pgPolicy('patterns are readable when shared or owned', {
      for: 'select',
      to: 'authenticated',
      using: sql`owner_id is null or owner_id = auth.uid()`,
    }),
    pgPolicy('users manage their own patterns', {
      for: 'all',
      to: 'authenticated',
      using: sql`owner_id = auth.uid()`,
      withCheck: sql`owner_id = auth.uid()`,
    }),
  ],
)
