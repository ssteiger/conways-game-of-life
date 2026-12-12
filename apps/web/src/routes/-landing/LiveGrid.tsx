import { cn } from '@conways-game-of-life/ui'
import * as React from 'react'

import { loadEngine } from '../_authenticated/_app/simulator/-components/lifeSession'

type Universe = import('@conways-game-of-life/life-engine').Universe

export interface LiveGridProps {
  /** A pattern to centre on the grid. Without one the grid starts as a random soup. */
  rle?: string
  /** B/S rule; defaults to the pattern's own rule or Conway's B3/S23. */
  rule?: string
  /** Soup density between 0 and 1 when there is no pattern. */
  density?: number
  /**
   * Fixed grid size in cells. Leave it out and the grid fills its container
   * with cells of `cell` pixels.
   */
  cols?: number
  rows?: number
  /** Pixel size of one cell when filling the container. */
  cell?: number
  /** Generations per second. */
  speed?: number
  /** Start over after this many generations. */
  resetAfter?: number
  /** Start over once the grid repeats a recent state (soups only). */
  reseedOnSettle?: boolean
  /** Wrap the edges around (torus) or keep them permanently dead. */
  wrap?: boolean
  /** Paint a translucent background each frame so dying cells fade out. */
  trail?: boolean
  background?: string
  color?: string
  className?: string
  /** Called after every generation with the generation and population. */
  onTick?: (generation: number, population: number) => void
  /** Read out by screen readers in place of the animation. */
  label: string
}

function prefersReducedMotion(): boolean {
  const choice = document.documentElement.dataset.motion
  if (choice === 'reduce') return true
  if (choice === 'full') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Turns an opaque colour into the same colour at `alpha`, for the fading trail. */
function withAlpha(color: string, alpha: number): string {
  if (color.startsWith('oklch(') && !color.includes('/'))
    return color.replace(/\)$/, ` / ${alpha})`)
  return color
}

/**
 * A small, self-running Game of Life on the app's Rust/WASM engine. Used all
 * over the landing page: the hero background, the pattern showcase and the
 * rule comparison. It only animates while on screen, and shows a still frame
 * when the visitor prefers less motion.
 */
export function LiveGrid({
  rle,
  rule,
  density = 0.22,
  cols: fixedCols,
  rows: fixedRows,
  cell = 10,
  speed = 10,
  resetAfter,
  reseedOnSettle = false,
  wrap = true,
  trail = false,
  background = 'oklch(0.16 0.02 270)',
  color = 'oklch(0.72 0.17 279)',
  className,
  onTick,
  label,
}: LiveGridProps) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const onTickRef = React.useRef(onTick)
  onTickRef.current = onTick

  React.useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!container || !canvas || !ctx) return

    let cancelled = false
    let frame = 0
    let universe: Universe | null = null
    let memory: WebAssembly.Memory | null = null
    let cols = 0
    let rows = 0
    let px = cell
    let offsetX = 0
    let offsetY = 0
    let lastTick = 0
    let visible = false
    let animate = true
    const recent = new Map<string, number>()
    const trailColor = withAlpha(background, 0.32)

    const start = () => {
      if (!universe) return
      recent.clear()
      if (rle) {
        universe.load_rle_centered(rle)
        if (rule) universe.set_rule(rule)
      } else {
        if (rule) universe.set_rule(rule)
        universe.randomize(Math.floor(Math.random() * 2 ** 32), density)
      }
      onTickRef.current?.(universe.generation, universe.population)
    }

    const draw = (fade: boolean) => {
      if (!universe || !memory) return
      const dpr = window.devicePixelRatio || 1
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.fillStyle = fade ? trailColor : background
      ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr)
      const cells = new Uint8Array(memory.buffer, universe.cells_ptr(), cols * rows)
      ctx.fillStyle = color
      const gap = px >= 6 ? 1 : 0
      for (let i = 0; i < cells.length; i++) {
        if (cells[i])
          ctx.fillRect(
            offsetX + (i % cols) * px + gap,
            offsetY + Math.floor(i / cols) * px + gap,
            px - gap * 2,
            px - gap * 2,
          )
      }
    }

    const resize = () => {
      if (!universe) return
      const { width, height } = container.getBoundingClientRect()
      if (width === 0 || height === 0) return
      const dpr = window.devicePixelRatio || 1
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      let nextCols: number
      let nextRows: number
      if (fixedCols && fixedRows) {
        nextCols = fixedCols
        nextRows = fixedRows
        px = Math.min(width / fixedCols, height / fixedRows)
        offsetX = (width - px * fixedCols) / 2
        offsetY = (height - px * fixedRows) / 2
      } else {
        px = cell
        offsetX = 0
        offsetY = 0
        nextCols = Math.max(8, Math.ceil(width / cell))
        nextRows = Math.max(8, Math.ceil(height / cell))
      }
      if (nextCols !== cols || nextRows !== rows) {
        cols = nextCols
        rows = nextRows
        universe.resize(cols, rows)
        start()
      }
      draw(false)
    }

    const step = () => {
      if (!universe) return
      universe.tick(1)
      const g = universe.generation
      onTickRef.current?.(g, universe.population)
      if (resetAfter !== undefined && g >= resetAfter) {
        start()
        return
      }
      if (reseedOnSettle) {
        const hash = universe.state_hash()
        const seenAt = recent.get(hash)
        if (seenAt !== undefined && g - seenAt <= 30) {
          start()
          return
        }
        recent.set(hash, g)
        if (recent.size > 64) {
          const oldest = recent.keys().next()
          if (!oldest.done) recent.delete(oldest.value)
        }
      }
    }

    const loop = (now: number) => {
      if (cancelled || !universe) return
      if (now - lastTick >= 1000 / speed) {
        lastTick = now
        step()
      }
      draw(trail)
      frame = visible ? requestAnimationFrame(loop) : 0
    }

    const resizeObserver = new ResizeObserver(resize)
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false
      if (visible && animate && universe && !frame) frame = requestAnimationFrame(loop)
    })

    loadEngine()
      .then((engine) => {
        if (cancelled) return
        universe = new engine.mod.Universe(8, 8)
        universe.wrap = wrap
        memory = engine.memory
        resizeObserver.observe(container)
        resize()
        if (prefersReducedMotion()) {
          animate = false
          // Soups look better settled a little; patterns show as drawn.
          if (!rle) universe.tick(40)
          draw(false)
        } else {
          visibility.observe(container)
        }
      })
      .catch(() => {
        // The background colour stays; the animation is decorative.
      })

    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      visibility.disconnect()
      universe?.free()
    }
  }, [
    rle,
    rule,
    density,
    fixedCols,
    fixedRows,
    cell,
    speed,
    resetAfter,
    reseedOnSettle,
    wrap,
    trail,
    background,
    color,
  ])

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={label}
      className={cn('overflow-hidden', !className?.includes('absolute') && 'relative', className)}
      style={{ background }}
    >
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 block h-full w-full" />
    </div>
  )
}
