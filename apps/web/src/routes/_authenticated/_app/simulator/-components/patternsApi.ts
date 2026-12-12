/*
 * Server functions for the pattern library. Shared patterns have no owner;
 * a user's own patterns carry their id. Every query filters by the signed-in
 * user here, because the app connects to Postgres directly (row level security
 * in the migration covers the Supabase API).
 */
import { createServerFn } from '@tanstack/react-start'
import { postgres_db, schema } from '@vibe-coding-boilerplate/db-drizzle'
import { and, asc, eq, isNull, or, sql } from 'drizzle-orm'

import { requireSignedInUser } from '~/lib/utils/supabase/server'

export const PATTERN_KINDS = [
  'Spaceship',
  'Oscillator',
  'Gun',
  'Methuselah',
  'Still life',
  'Other',
] as const
export type PatternKind = (typeof PATTERN_KINDS)[number]

export interface PatternRow {
  id: string
  slug: string | null
  /** True for the user's own patterns, false for the shared library. */
  mine: boolean
  name: string
  description: string | null
  kind: string
  rle: string
  rule: string
  width: number
  height: number
  population: number
  updated_at: string
}

export interface PatternInput {
  name: string
  description?: string | null
  kind?: string
  rle: string
  rule: string
  width: number
  height: number
  population: number
}

const MAX_RLE_LENGTH = 1_000_000

function cleanInput(input: PatternInput) {
  const name = String(input.name ?? '').trim()
  if (name.length < 1 || name.length > 120)
    throw new Error('Give the pattern a name of 1 to 120 characters.')
  const description = input.description ? String(input.description).trim().slice(0, 2000) : null
  const kind = PATTERN_KINDS.includes(input.kind as PatternKind)
    ? (input.kind as PatternKind)
    : 'Other'
  const rle = String(input.rle ?? '')
  if (!rle.trim()) throw new Error('The pattern is empty.')
  if (rle.length > MAX_RLE_LENGTH) throw new Error('The pattern is too large to save.')
  const rule = String(input.rule ?? 'B3/S23').slice(0, 40)
  const int = (v: unknown, label: string) => {
    const n = Number(v)
    if (!Number.isInteger(n) || n < 0 || n > 10_000_000) throw new Error(`Invalid ${label}.`)
    return n
  }
  return {
    name,
    description: description || null,
    kind,
    rle,
    rule,
    width: int(input.width, 'width'),
    height: int(input.height, 'height'),
    population: int(input.population, 'population'),
  }
}

const columns = (userId: string) => ({
  id: schema.patterns.id,
  slug: schema.patterns.slug,
  mine: sql<boolean>`${schema.patterns.owner_id} is not null and ${schema.patterns.owner_id} = ${userId}`,
  name: schema.patterns.name,
  description: schema.patterns.description,
  kind: schema.patterns.kind,
  rle: schema.patterns.rle,
  rule: schema.patterns.rule,
  width: schema.patterns.width,
  height: schema.patterns.height,
  population: schema.patterns.population,
  updated_at: schema.patterns.updated_at,
})

/** The shared library plus the signed-in user's own patterns. */
export const listPatterns = createServerFn({ method: 'GET' }).handler(
  async (): Promise<PatternRow[]> => {
    const user = await requireSignedInUser('Sign in to see the pattern library')
    return postgres_db
      .select(columns(user.id))
      .from(schema.patterns)
      .where(or(isNull(schema.patterns.owner_id), eq(schema.patterns.owner_id, user.id)))
      .orderBy(asc(schema.patterns.kind), asc(schema.patterns.name))
  },
)

export const createPattern = createServerFn({ method: 'POST' })
  .inputValidator((data: PatternInput) => data)
  .handler(async ({ data }): Promise<PatternRow> => {
    const user = await requireSignedInUser('Sign in to save patterns')
    const [row] = await postgres_db
      .insert(schema.patterns)
      .values({ ...cleanInput(data), owner_id: user.id })
      .returning(columns(user.id))
    if (!row) throw new Error('The pattern was not saved.')
    return row
  })

/** Overwrites one of the user's own patterns. Library patterns can't be changed. */
export const updatePattern = createServerFn({ method: 'POST' })
  .inputValidator((data: PatternInput & { id: string }) => data)
  .handler(async ({ data }): Promise<PatternRow> => {
    const user = await requireSignedInUser('Sign in to save patterns')
    const [row] = await postgres_db
      .update(schema.patterns)
      .set({ ...cleanInput(data), updated_at: sql`now()` })
      .where(and(eq(schema.patterns.id, String(data.id)), eq(schema.patterns.owner_id, user.id)))
      .returning(columns(user.id))
    if (!row) throw new Error('That pattern was not found among yours.')
    return row
  })

export const deletePattern = createServerFn({ method: 'POST' })
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const user = await requireSignedInUser('Sign in to delete patterns')
    const deleted = await postgres_db
      .delete(schema.patterns)
      .where(and(eq(schema.patterns.id, String(data.id)), eq(schema.patterns.owner_id, user.id)))
      .returning({ id: schema.patterns.id })
    if (!deleted.length) throw new Error('That pattern was not found among yours.')
    return { id: String(data.id) }
  })
