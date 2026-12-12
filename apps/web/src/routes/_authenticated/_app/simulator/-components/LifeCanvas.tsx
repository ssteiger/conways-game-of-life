import * as React from 'react'

import type { LifeSession } from './lifeSession'

export type CanvasTool = 'draw' | 'pan'

export interface LifeCanvasHandle {
  /** Zooms and centres so the whole grid fits. */
  fit: () => void
}

interface View {
  /** Size of one cell in CSS pixels. */
  cell: number
  /** Screen position (CSS px) of the grid's top-left corner. */
  x: number
  y: number
}

interface Colors {
  /** Lines between cells when zoomed in; off in the simulator settings. */
  gridLines: boolean
  board: string
  grid: string
  outline: string
  /** The live-cell colour packed as little-endian RGBA for ImageData. */
  alive: number
}

const MIN_CELL = 0.5
const MAX_CELL = 64
/** Grid lines appear once cells are at least this many pixels wide. */
const GRID_LINES_FROM = 8

/** Resolves a CSS colour (oklch, var(), …) to RGBA bytes via a 1×1 canvas. */
function resolveColor(css: string): [number, number, number, number] {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return [0, 0, 0, 255]
  ctx.fillStyle = css
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
  return [r ?? 0, g ?? 0, b ?? 0, a ?? 255]
}

function readColors(el: Element): Colors {
  const style = getComputedStyle(el)
  const v = (name: string) => style.getPropertyValue(name).trim()
  const [r, g, b] = resolveColor(v('--life-cell') || v('--foreground') || '#111')
  return {
    gridLines: document.documentElement.dataset.gridLines !== 'off',
    board: v('--background') || '#fff',
    grid: v('--border') || '#ddd',
    outline: v('--border') || '#ddd',
    // ImageData is RGBA in memory; a Uint32Array view on little-endian machines reads it as ABGR.
    alive: ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0,
  }
}

/** Every cell on the straight line between two cells, so fast drags don't leave gaps. */
function lineCells(x0: number, y0: number, x1: number, y1: number): [number, number][] {
  const cells: [number, number][] = []
  const dx = Math.abs(x1 - x0)
  const dy = -Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1
  const sy = y0 < y1 ? 1 : -1
  let err = dx + dy
  let x = x0
  let y = y0
  for (;;) {
    cells.push([x, y])
    if (x === x1 && y === y1) break
    const e2 = 2 * err
    if (e2 >= dy) {
      err += dy
      x += sx
    }
    if (e2 <= dx) {
      err += dx
      y += sy
    }
  }
  return cells
}

export function LifeCanvas({
  session,
  tool,
  className,
  ref,
}: {
  session: LifeSession
  tool: CanvasTool
  className?: string
  ref?: React.Ref<LifeCanvasHandle>
}) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const viewRef = React.useRef<View>({ cell: 6, x: 0, y: 0 })
  const sizeRef = React.useRef({ width: 0, height: 0 })
  const colorsRef = React.useRef<Colors | null>(null)
  const offscreenRef = React.useRef<{
    canvas: HTMLCanvasElement
    image: ImageData
    pixels: Uint32Array
  } | null>(null)
  const frameRef = React.useRef(0)
  const toolRef = React.useRef(tool)
  React.useEffect(() => {
    toolRef.current = tool
  }, [tool])
  const [hover, setHover] = React.useState<{ x: number; y: number } | null>(null)

  const draw = React.useCallback(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    colorsRef.current ??= readColors(container)
    const colors = colorsRef.current
    const { width, height } = sizeRef.current
    const dpr = window.devicePixelRatio || 1
    const u = session.universe
    const gw = u.width
    const gh = u.height

    // Write the cells into an offscreen canvas at one pixel per cell, then scale it up.
    let off = offscreenRef.current
    if (!off || off.canvas.width !== gw || off.canvas.height !== gh) {
      const c = document.createElement('canvas')
      c.width = gw
      c.height = gh
      const image = new ImageData(gw, gh)
      off = { canvas: c, image, pixels: new Uint32Array(image.data.buffer) }
      offscreenRef.current = off
    }
    const cells = session.cells()
    const { pixels } = off
    const alive = colors.alive
    for (let i = 0; i < cells.length; i++) pixels[i] = cells[i] ? alive : 0
    off.canvas.getContext('2d')?.putImageData(off.image, 0, 0)

    const view = viewRef.current
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)
    const bw = gw * view.cell
    const bh = gh * view.cell
    ctx.fillStyle = colors.board
    ctx.fillRect(view.x, view.y, bw, bh)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(off.canvas, view.x, view.y, bw, bh)

    if (colors.gridLines && view.cell >= GRID_LINES_FROM) {
      ctx.strokeStyle = colors.grid
      ctx.lineWidth = 1 / dpr
      ctx.beginPath()
      const x0 = Math.max(0, Math.floor(-view.x / view.cell))
      const x1 = Math.min(gw, Math.ceil((width - view.x) / view.cell))
      const y0 = Math.max(0, Math.floor(-view.y / view.cell))
      const y1 = Math.min(gh, Math.ceil((height - view.y) / view.cell))
      for (let x = x0; x <= x1; x++) {
        const px = Math.round((view.x + x * view.cell) * dpr) / dpr
        ctx.moveTo(px, view.y + y0 * view.cell)
        ctx.lineTo(px, view.y + y1 * view.cell)
      }
      for (let y = y0; y <= y1; y++) {
        const py = Math.round((view.y + y * view.cell) * dpr) / dpr
        ctx.moveTo(view.x + x0 * view.cell, py)
        ctx.lineTo(view.x + x1 * view.cell, py)
      }
      ctx.stroke()
    }

    ctx.strokeStyle = colors.outline
    ctx.lineWidth = 1
    ctx.strokeRect(view.x - 0.5, view.y - 0.5, bw + 1, bh + 1)
  }, [session])

  const requestDraw = React.useCallback(() => {
    if (frameRef.current) return
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0
      draw()
    })
  }, [draw])

  const fit = React.useCallback(() => {
    const { width, height } = sizeRef.current
    const u = session.universe
    if (!width || !height) return
    const padding = 16
    const cell = Math.max(
      MIN_CELL,
      Math.min(MAX_CELL, (width - padding * 2) / u.width, (height - padding * 2) / u.height),
    )
    viewRef.current = {
      cell,
      x: (width - u.width * cell) / 2,
      y: (height - u.height * cell) / 2,
    }
    requestDraw()
  }, [session, requestDraw])

  React.useImperativeHandle(ref, () => ({ fit }), [fit])

  // Size the canvas to its container, and fit the grid the first time we know the size.
  React.useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return
    let fitted = false
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const { width, height } = entry.contentRect
      const dpr = window.devicePixelRatio || 1
      sizeRef.current = { width, height }
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      if (!fitted && width > 0 && height > 0) {
        fitted = true
        fit()
      }
      draw()
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [draw, fit])

  // Redraw whenever the simulation changes; refit when the grid size changes.
  React.useEffect(() => {
    let lastSize = `${session.universe.width}x${session.universe.height}`
    return session.subscribe(() => {
      const size = `${session.universe.width}x${session.universe.height}`
      if (size !== lastSize) {
        lastSize = size
        fit()
      }
      requestDraw()
    })
  }, [session, requestDraw, fit])

  // Pick up theme and cell-colour changes by re-reading the CSS colours.
  React.useEffect(() => {
    const observer = new MutationObserver(() => {
      colorsRef.current = null
      requestDraw()
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-theme', 'data-grid-lines'],
    })
    return () => observer.disconnect()
  }, [requestDraw])

  React.useEffect(
    () => () => {
      cancelAnimationFrame(frameRef.current)
      // Strict mode remounts: a cancelled frame must not block the next request.
      frameRef.current = 0
    },
    [],
  )

  // Wheel zoom around the pointer. Registered by hand so it can preventDefault (React's is passive).
  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const rect = canvas.getBoundingClientRect()
      const px = event.clientX - rect.left
      const py = event.clientY - rect.top
      const view = viewRef.current
      // Trackpad pinches arrive as ctrl+wheel with small deltas; scale those up a little.
      const speed = event.ctrlKey ? 0.01 : 0.0015
      const cell = Math.min(
        MAX_CELL,
        Math.max(MIN_CELL, view.cell * Math.exp(-event.deltaY * speed)),
      )
      const k = cell / view.cell
      viewRef.current = { cell, x: px - (px - view.x) * k, y: py - (py - view.y) * k }
      requestDraw()
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [requestDraw])

  const cellAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const view = viewRef.current
    const x = Math.floor((clientX - rect.left - view.x) / view.cell)
    const y = Math.floor((clientY - rect.top - view.y) / view.cell)
    if (x < 0 || y < 0 || x >= session.universe.width || y >= session.universe.height) return null
    return { x, y }
  }

  const gesture = React.useRef<
    | { kind: 'pan'; startX: number; startY: number; viewX: number; viewY: number }
    | { kind: 'draw'; alive: boolean; last: { x: number; y: number } | null }
    | null
  >(null)

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    const wantsPan =
      toolRef.current === 'pan' || event.button === 1 || event.button === 2 || event.shiftKey
    if (wantsPan) {
      gesture.current = {
        kind: 'pan',
        startX: event.clientX,
        startY: event.clientY,
        viewX: viewRef.current.x,
        viewY: viewRef.current.y,
      }
      return
    }
    if (event.button !== 0) return
    const cell = cellAt(event.clientX, event.clientY)
    // Start on a live cell to erase, on a dead one to draw.
    const alive = cell ? !session.getCell(cell.x, cell.y) : true
    gesture.current = { kind: 'draw', alive, last: cell }
    if (cell) session.setCell(cell.x, cell.y, alive)
  }

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const cell = cellAt(event.clientX, event.clientY)
    setHover((prev) => (prev?.x === cell?.x && prev?.y === cell?.y ? prev : cell))
    const g = gesture.current
    if (!g) return
    if (g.kind === 'pan') {
      viewRef.current = {
        ...viewRef.current,
        x: g.viewX + event.clientX - g.startX,
        y: g.viewY + event.clientY - g.startY,
      }
      requestDraw()
      return
    }
    if (!cell) return
    const from = g.last ?? cell
    for (const [x, y] of lineCells(from.x, from.y, cell.x, cell.y)) session.setCell(x, y, g.alive)
    g.last = cell
  }

  const endGesture = () => {
    gesture.current = null
  }

  return (
    <div ref={containerRef} className={className}>
      <canvas
        ref={canvasRef}
        className="block touch-none select-none"
        style={{ cursor: tool === 'pan' ? 'grab' : 'crosshair' }}
        aria-label="Game of Life grid. Click or drag to draw cells; shift-drag or right-drag to pan; scroll to zoom."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endGesture}
        onPointerCancel={endGesture}
        onPointerLeave={() => setHover(null)}
        onContextMenu={(event) => event.preventDefault()}
      />
      {hover ? (
        <div className="pointer-events-none absolute bottom-2 left-2 rounded-none border bg-background/90 px-2 py-0.5 font-mono text-xs text-muted-foreground tabular-nums">
          {hover.x}, {hover.y}
        </div>
      ) : null}
    </div>
  )
}
