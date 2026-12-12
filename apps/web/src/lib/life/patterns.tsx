/*
 * Client-side helpers shared by the pages that list patterns: the engine as a
 * hook, reading RLE, thumbnails, PNG export and the pattern query.
 */
import { cn } from '@conways-game-of-life/ui'
import { useQuery } from '@tanstack/react-query'
import * as React from 'react'

import { BUILTIN_PATTERNS } from '~/routes/_authenticated/_app/simulator/-components/builtinPatterns'
import {
  type ParsedRle,
  loadEngine,
} from '~/routes/_authenticated/_app/simulator/-components/lifeSession'
import {
  PATTERN_KINDS,
  type PatternRow,
  listPatterns,
} from '~/routes/_authenticated/_app/simulator/-components/patternsApi'

export type Engine = Awaited<ReturnType<typeof loadEngine>>

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** The WASM engine once it has loaded in the browser, or null before (and on the server). */
export function useEngine(): { engine: Engine | null; error: string | null } {
  const [engine, setEngine] = React.useState<Engine | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  React.useEffect(() => {
    let cancelled = false
    loadEngine()
      .then((e) => !cancelled && setEngine(e))
      .catch((e: unknown) => !cancelled && setError(errorMessage(e)))
    return () => {
      cancelled = true
    }
  }, [])
  return { engine, error }
}

/** Reads an RLE pattern without loading it. Throws with a readable message on bad RLE. */
export function parseRle(engine: Engine, rle: string): ParsedRle & { comments: string[] } {
  const p = engine.mod.parse_rle(rle)
  try {
    return {
      name: p.name ?? null,
      width: p.width,
      height: p.height,
      rule: p.rule ?? null,
      cells: p.cells,
      comments: p.comments,
    }
  } finally {
    p.free()
  }
}

/** Draws a parsed pattern centred in a square canvas of `size` CSS pixels. */
function drawPattern(
  canvas: HTMLCanvasElement,
  parsed: ParsedRle,
  size: number,
  options: { padding: number; maxCell: number; color: string; background?: string },
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const dpr = window.devicePixelRatio || 1
  canvas.width = size * dpr
  canvas.height = size * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, size, size)
  if (options.background) {
    ctx.fillStyle = options.background
    ctx.fillRect(0, 0, size, size)
  }
  const w = Math.max(1, parsed.width)
  const h = Math.max(1, parsed.height)
  const inner = size - options.padding * 2
  const cell = Math.min(inner / w, inner / h, options.maxCell)
  const ox = (size - w * cell) / 2
  const oy = (size - h * cell) / 2
  ctx.fillStyle = options.color
  const gap = cell >= 4 ? Math.min(1, cell / 8) : 0
  for (let i = 0; i < parsed.cells.length; i += 2) {
    const x = parsed.cells[i] ?? 0
    const y = parsed.cells[i + 1] ?? 0
    ctx.fillRect(ox + x * cell, oy + y * cell, Math.max(0.6, cell - gap), Math.max(0.6, cell - gap))
  }
}

/** A picture of a pattern, drawn from its RLE. Blank until the engine loads. */
export function PatternThumb({
  engine,
  rle,
  size = 36,
  className,
}: {
  engine: Engine | null
  rle: string
  size?: number
  className?: string
}) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  React.useEffect(() => {
    const canvas = ref.current
    if (!canvas || !engine) return
    let parsed: ParsedRle
    try {
      parsed = parseRle(engine, rle)
    } catch {
      return
    }
    const style = getComputedStyle(canvas)
    const color = style.getPropertyValue('--life-cell').trim() || style.color
    drawPattern(canvas, parsed, size, {
      padding: Math.max(2, size / 12),
      maxCell: Math.max(6, size / 8),
      color,
    })
  }, [engine, rle, size])
  return (
    <canvas
      ref={ref}
      aria-hidden
      className={cn('shrink-0 rounded-none border bg-background text-foreground', className)}
      style={{ width: size, height: size }}
    />
  )
}

/** A PNG of the pattern at `cell` pixels per cell, with a margin of `margin` cells. */
export async function patternPng(
  engine: Engine,
  rle: string,
  { cell = 10, margin = 2, dark = false, gridLines = true } = {},
): Promise<Blob> {
  const parsed = parseRle(engine, rle)
  const w = (Math.max(1, parsed.width) + margin * 2) * cell
  const h = (Math.max(1, parsed.height) + margin * 2) * cell
  if (w * h > 64_000_000) throw new Error('That pattern is too big for a PNG at this cell size.')
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser cannot draw images.')
  const bg = dark ? '#000000' : '#ffffff'
  const fg = dark ? '#ffffff' : '#000000'
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
  if (gridLines && cell >= 6) {
    ctx.strokeStyle = dark ? '#262626' : '#e5e5e5'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = 0; x <= w; x += cell) {
      ctx.moveTo(x + 0.5, 0)
      ctx.lineTo(x + 0.5, h)
    }
    for (let y = 0; y <= h; y += cell) {
      ctx.moveTo(0, y + 0.5)
      ctx.lineTo(w, y + 0.5)
    }
    ctx.stroke()
  }
  ctx.fillStyle = fg
  const gap = gridLines && cell >= 6 ? 1 : 0
  for (let i = 0; i < parsed.cells.length; i += 2) {
    const x = (parsed.cells[i] ?? 0) + margin
    const y = (parsed.cells[i + 1] ?? 0) + margin
    ctx.fillRect(x * cell + gap, y * cell + gap, cell - gap, cell - gap)
  }
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('The PNG could not be made.'))),
      'image/png',
    ),
  )
}

export const PATTERNS_QUERY_KEY = ['patterns'] as const

/** The built-in list, shaped like database rows, for when the database can't be reached. */
export const FALLBACK_PATTERNS: PatternRow[] = BUILTIN_PATTERNS.map((p) => ({
  id: `builtin:${p.id}`,
  slug: p.id,
  mine: false,
  name: p.name,
  description: p.description,
  kind: p.kind,
  rle: p.rle,
  rule: 'B3/S23',
  width: 0,
  height: 0,
  population: 0,
  updated_at: '',
}))

/** The shared library and the user's own patterns, or the built-ins when offline. */
export function usePatterns() {
  const query = useQuery({
    queryKey: PATTERNS_QUERY_KEY,
    queryFn: () => listPatterns(),
    staleTime: 60_000,
  })
  const offline = Boolean(query.error)
  const rows = query.data ?? (offline ? FALLBACK_PATTERNS : [])
  return {
    ...query,
    offline,
    rows,
    library: rows.filter((p) => !p.mine),
    mine: rows.filter((p) => p.mine),
  }
}

export function kindOf(p: PatternRow): (typeof PATTERN_KINDS)[number] {
  return PATTERN_KINDS.includes(p.kind as never)
    ? (p.kind as (typeof PATTERN_KINDS)[number])
    : 'Other'
}

/** Size and population worked out from the RLE, for rows that don't carry them. */
export function measure(engine: Engine | null, p: PatternRow) {
  if (p.population || !engine) return { width: p.width, height: p.height, population: p.population }
  try {
    const parsed = parseRle(engine, p.rle)
    return { width: parsed.width, height: parsed.height, population: parsed.cells.length / 2 }
  } catch {
    return { width: 0, height: 0, population: 0 }
  }
}

/**
 * Runs `cleanup` once the component has really unmounted. Strict mode unmounts
 * and remounts every component once in development; freeing WASM memory on
 * that first, fake unmount would leave the remounted component holding freed
 * memory, so the cleanup waits a tick and skips if the component came back.
 */
export function useCleanupOnUnmount(cleanup: () => void) {
  const latest = React.useRef(cleanup)
  const mounted = React.useRef(false)
  React.useEffect(() => {
    latest.current = cleanup
  })
  React.useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      setTimeout(() => {
        if (!mounted.current) latest.current()
      }, 0)
    }
  }, [])
}
