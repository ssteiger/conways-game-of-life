import * as React from 'react'

import { loadEngine } from '../../_authenticated/_app/simulator/-components/lifeSession'

/** Pixel size of one cell. */
const CELL = 9
/** Generations per second. */
const SPEED = 10
/** Start a fresh soup after this many generations, or sooner if it settles. */
const MAX_GENERATIONS = 1200

const BACKGROUND = 'oklch(0.16 0.02 270)'
/** The background at low opacity, painted each frame so dying cells fade out. */
const TRAIL = 'oklch(0.16 0.02 270 / 0.32)'
const CELL_COLOR = 'oklch(0.72 0.17 279)'

function prefersReducedMotion(): boolean {
  const choice = document.documentElement.dataset.motion
  if (choice === 'reduce') return true
  if (choice === 'full') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * The sign-in artwork: a live Game of Life soup running on the app's own
 * Rust/WASM engine, with fading trails. It re-seeds itself when the soup
 * settles, and shows a single still frame when the user prefers less motion.
 */
export function LifeArtwork({ caption }: { caption: { title: string; text: string } }) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)

  React.useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!container || !canvas || !ctx) return

    let cancelled = false
    let frame = 0
    let universe: import('@vibe-coding-boilerplate/life-engine').Universe | null = null
    let memory: WebAssembly.Memory | null = null
    let cols = 0
    let rows = 0
    let lastTick = 0
    const recent = new Map<string, number>()

    const seed = () => {
      if (!universe) return
      universe.randomize(Math.floor(Math.random() * 2 ** 32), 0.22)
      recent.clear()
    }

    const draw = (trail: boolean) => {
      if (!universe || !memory) return
      const dpr = window.devicePixelRatio || 1
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.fillStyle = trail ? TRAIL : BACKGROUND
      ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr)
      const cells = new Uint8Array(memory.buffer, universe.cells_ptr(), cols * rows)
      ctx.fillStyle = CELL_COLOR
      for (let i = 0; i < cells.length; i++) {
        if (cells[i])
          ctx.fillRect((i % cols) * CELL + 1, Math.floor(i / cols) * CELL + 1, CELL - 2, CELL - 2)
      }
    }

    const resize = () => {
      if (!universe) return
      const { width, height } = container.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      const nextCols = Math.max(8, Math.ceil(width / CELL))
      const nextRows = Math.max(8, Math.ceil(height / CELL))
      if (nextCols !== cols || nextRows !== rows) {
        cols = nextCols
        rows = nextRows
        universe.resize(cols, rows)
        seed()
      }
      draw(false)
    }

    const loop = (now: number) => {
      if (cancelled || !universe) return
      if (now - lastTick >= 1000 / SPEED) {
        lastTick = now
        universe.tick(1)
        // Re-seed once the soup has settled into still lifes and blinkers, or after a while.
        const hash = universe.state_hash()
        const seenAt = recent.get(hash)
        const g = universe.generation
        if ((seenAt !== undefined && g - seenAt <= 30) || g >= MAX_GENERATIONS) seed()
        else {
          recent.set(hash, g)
          if (recent.size > 64) {
            const oldest = recent.keys().next()
            if (!oldest.done) recent.delete(oldest.value)
          }
        }
      }
      draw(true)
      frame = requestAnimationFrame(loop)
    }

    const observer = new ResizeObserver(resize)

    loadEngine()
      .then((engine) => {
        if (cancelled) return
        universe = new engine.mod.Universe(8, 8)
        memory = engine.memory
        observer.observe(container)
        resize()
        if (prefersReducedMotion()) {
          // A settled-looking still frame instead of animation.
          universe.tick(40)
          draw(false)
        } else {
          frame = requestAnimationFrame(loop)
        }
      })
      .catch(() => {
        // The gradient background stays; the artwork is decorative.
      })

    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      universe?.free()
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="absolute inset-0"
      style={{
        background: `radial-gradient(at 20% 10%, oklch(0.3 0.12 279) 0%, transparent 60%), ${BACKGROUND}`,
      }}
    >
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 block" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
      <div className="absolute inset-0 border-r border-white/10" />
      <div className="absolute right-12 bottom-12 left-12 space-y-2">
        <p className="text-balance text-xl font-medium text-white">{caption.title}</p>
        <p className="text-sm text-white/75">{caption.text}</p>
      </div>
    </div>
  )
}
