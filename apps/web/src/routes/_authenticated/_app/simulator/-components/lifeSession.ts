/*
 * Client-only glue between the Rust/WASM engine and React. A LifeSession owns
 * one Universe, runs the play loop on requestAnimationFrame, keeps the
 * population history, a rewindable timeline and a running analysis of what
 * the pattern is doing, and lets React subscribe through useSyncExternalStore.
 *
 * Rewinding works because Life is deterministic: the session keeps a copy of
 * the grid every KEYFRAME_EVERY generations, and to show generation g it
 * restores the nearest earlier copy and steps forward. Any edit at generation g
 * forgets everything after g and starts a new branch from there.
 */
import type { Universe } from '@vibe-coding-boilerplate/life-engine'

type EngineModule = typeof import('@vibe-coding-boilerplate/life-engine')

interface Engine {
  mod: EngineModule
  memory: WebAssembly.Memory
}

let enginePromise: Promise<Engine> | null = null

/** Loads and instantiates the WASM engine once per page load. Browser only. */
export function loadEngine(): Promise<Engine> {
  enginePromise ??= (async () => {
    const [mod, wasm] = await Promise.all([
      import('@vibe-coding-boilerplate/life-engine'),
      import('@vibe-coding-boilerplate/life-engine/life_engine_bg.wasm?url'),
    ])
    const output = await mod.default({ module_or_path: wasm.default })
    return { mod, memory: output.memory }
  })()
  enginePromise.catch(() => {
    enginePromise = null
  })
  return enginePromise
}

export interface ParsedRle {
  name: string | null
  width: number
  height: number
  rule: string | null
  /** Flat [x0, y0, x1, y1, …] live-cell coordinates. */
  cells: Uint32Array
}

export interface HistoryPoint {
  generation: number
  population: number
}

/** What the pattern settled into, as far as the session can tell. */
export type Behaviour =
  | { kind: 'empty'; since: number }
  | { kind: 'still'; since: number }
  | { kind: 'oscillator'; period: number; since: number }
  | { kind: 'spaceship'; period: number; dx: number; dy: number; since: number }

export interface SessionSnapshot {
  generation: number
  population: number
  peakPopulation: number
  running: boolean
  /** Generations per second while running. */
  speed: number
  rule: string
  wrap: boolean
  width: number
  height: number
  /** Increments whenever the cells may have changed; the canvas redraws on it. */
  version: number
  /** The name of the pattern last loaded, if any. */
  patternName: string | null
  /** The saved pattern (library or yours) last loaded or saved, if any. */
  patternId: string | null
  /** Population per generation, oldest first. A fresh array on every change. */
  history: readonly HistoryPoint[]
  /** Furthest generation computed on this branch. Above `generation` while rewound. */
  frontier: number
  /** Earliest generation the timeline can rewind to. */
  earliest: number
  /** Size of the live cells' bounding box, or null when empty. */
  bounds: { width: number; height: number } | null
  behaviour: Behaviour | null
}

/** Most population points kept for the chart. Older ones are dropped. */
const HISTORY_LIMIT = 5000
/** Upper bound on generations computed in one animation frame, so a slow tab can't freeze. */
const MAX_TICKS_PER_FRAME = 20
/** A copy of the grid is kept every this many generations for rewinding. */
const KEYFRAME_EVERY = 32
/** Memory the rewind copies may use. Bigger grids get a shorter timeline. */
const KEYFRAME_BUDGET_BYTES = 48 * 1024 * 1024
/** How many past states the analysis remembers; longer periods go undetected. */
const ANALYSIS_MEMORY = 4096

export const SPEED_MIN = 1
export const SPEED_MAX = 120

interface Keyframe {
  generation: number
  cells: Uint8Array
}

/** Inserts into a Map used as a bounded FIFO, evicting the oldest entries. */
function remember<V>(map: Map<string, V>, key: string, value: V) {
  map.set(key, value)
  if (map.size > ANALYSIS_MEMORY) {
    const oldest = map.keys().next()
    if (!oldest.done) map.delete(oldest.value)
  }
}

export class LifeSession {
  readonly universe: Universe
  private readonly memory: WebAssembly.Memory
  private readonly engine: Engine
  private history: HistoryPoint[] = []
  private keyframes: Keyframe[] = []
  /** Set by edits; the keyframe is taken just before time moves, not on every drawn cell. */
  private keyframeDirty = false
  private frontier = 0
  private peak = 0
  private running = false
  private speed = 15
  private version = 0
  private patternName: string | null = null
  private patternId: string | null = null
  private seenStates = new Map<string, number>()
  private seenShapes = new Map<string, { generation: number; x: number; y: number }>()
  private behaviour: Behaviour | null = null
  private behaviourCheckedAt = 0
  private frame = 0
  private lastTime = 0
  private backlog = 0
  private listeners = new Set<() => void>()
  private snapshot: SessionSnapshot

  constructor(engine: Engine, width: number, height: number) {
    this.engine = engine
    this.universe = new engine.mod.Universe(width, height)
    this.memory = engine.memory
    this.startOver()
    this.snapshot = this.makeSnapshot()
  }

  // ---- subscription -------------------------------------------------------

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot = () => this.snapshot

  private makeSnapshot(): SessionSnapshot {
    const u = this.universe
    const b = u.bounds()
    return {
      generation: u.generation,
      population: u.population,
      peakPopulation: this.peak,
      running: this.running,
      speed: this.speed,
      rule: u.rule,
      wrap: u.wrap,
      width: u.width,
      height: u.height,
      version: this.version,
      patternName: this.patternName,
      patternId: this.patternId,
      history: this.history.slice(),
      frontier: this.frontier,
      earliest: this.keyframes[0]?.generation ?? u.generation,
      bounds: b ? { width: b[2] ?? 0, height: b[3] ?? 0 } : null,
      behaviour: this.behaviour,
    }
  }

  private emit() {
    this.version++
    this.snapshot = this.makeSnapshot()
    for (const listener of this.listeners) listener()
  }

  /** Zero-copy view of the cells (1 = alive). Make a new one after every call that can resize. */
  cells(): Uint8Array {
    const u = this.universe
    return new Uint8Array(this.memory.buffer, u.cells_ptr(), u.width * u.height)
  }

  // ---- timeline -----------------------------------------------------------

  private takeKeyframe() {
    const generation = this.universe.generation
    const cells = this.cells().slice()
    while (this.keyframes.length && (this.keyframes.at(-1)?.generation ?? -1) >= generation) {
      this.keyframes.pop()
    }
    this.keyframes.push({ generation, cells })
    const max = Math.max(8, Math.floor(KEYFRAME_BUDGET_BYTES / Math.max(1, cells.length)))
    while (this.keyframes.length > max) this.keyframes.shift()
    this.keyframeDirty = false
  }

  private flushKeyframe() {
    if (this.keyframeDirty) this.takeKeyframe()
  }

  /** Forgets everything after the current generation; the current state starts a new branch. */
  private branch() {
    const g = this.universe.generation
    const base = this.history[0]?.generation ?? g
    this.history = this.history.slice(0, Math.max(0, g - base))
    this.history.push({ generation: g, population: this.universe.population })
    this.peak = this.history.reduce((m, p) => Math.max(m, p.population), 0)
    this.frontier = g
    this.keyframes = this.keyframes.filter((k) => k.generation < g)
    this.keyframeDirty = true
    this.resetAnalysis()
  }

  /** Throws the whole timeline away, e.g. after loading a pattern. */
  private startOver() {
    this.history = []
    this.keyframes = []
    this.branch()
  }

  /** Called after each single-generation tick. */
  private advanced() {
    const g = this.universe.generation
    if (g <= this.frontier) return // replaying known territory after a rewind
    this.frontier = g
    const population = this.universe.population
    this.history.push({ generation: g, population })
    if (this.history.length > HISTORY_LIMIT) this.history.shift()
    this.peak = Math.max(this.peak, population)
    if (g % KEYFRAME_EVERY === 0) this.takeKeyframe()
    this.analyse()
  }

  private tickOnce() {
    this.flushKeyframe()
    this.universe.tick(1)
    this.advanced()
  }

  /** Shows generation `g`, clamped to what the timeline holds. */
  seek(g: number) {
    this.flushKeyframe()
    const earliest = this.keyframes[0]?.generation ?? this.universe.generation
    const target = Math.round(Math.min(this.frontier, Math.max(earliest, g)))
    if (target === this.universe.generation) return
    let start: Keyframe | undefined
    for (const k of this.keyframes) {
      if (k.generation <= target) start = k
      else break
    }
    if (!start) return
    // Stepping forward from where we are is cheaper than restoring, when possible.
    if (!(this.universe.generation < target && this.universe.generation >= start.generation)) {
      this.universe.restore(start.cells, start.generation)
    }
    while (this.universe.generation < target) this.universe.tick(1)
    this.emit()
  }

  /** Goes back one generation, if the timeline reaches that far. */
  stepBack() {
    this.pause()
    this.seek(this.universe.generation - 1)
  }

  /** Jumps to the latest computed generation. */
  seekLatest() {
    this.seek(this.frontier)
  }

  // ---- analysis -----------------------------------------------------------

  private resetAnalysis() {
    this.seenStates.clear()
    this.seenShapes.clear()
    this.behaviour = null
    this.behaviourCheckedAt = this.universe.generation
    this.analyse()
  }

  /**
   * Looks for repeats: the same cells as an earlier generation means a still
   * life or oscillator; the same shape somewhere else means a spaceship.
   */
  private analyse() {
    const u = this.universe
    const g = u.generation
    let found: Behaviour | null = null

    if (u.population === 0) {
      found = this.behaviour?.kind === 'empty' ? this.behaviour : { kind: 'empty', since: g }
    } else {
      const state = u.state_hash()
      const seenAt = this.seenStates.get(state)
      if (seenAt !== undefined) {
        const period = g - seenAt
        const prev = this.behaviour
        const continues =
          (period === 1 && prev?.kind === 'still') ||
          (prev?.kind === 'oscillator' && prev.period === period)
        const since = continues && prev ? prev.since : seenAt
        found = period === 1 ? { kind: 'still', since } : { kind: 'oscillator', period, since }
      }
      remember(this.seenStates, state, g)

      const shape = u.shape_hash()
      const b = u.bounds()
      if (shape && b) {
        const x = b[0] ?? 0
        const y = b[1] ?? 0
        const prevShape = this.seenShapes.get(shape)
        if (!found && prevShape) {
          const period = g - prevShape.generation
          const dx = x - prevShape.x
          const dy = y - prevShape.y
          // Nothing in Life moves faster than one cell per generation; bigger jumps are
          // the bounding box wrapping around the grid's edge, not real motion.
          if ((dx || dy) && Math.abs(dx) <= period && Math.abs(dy) <= period) {
            const prev = this.behaviour
            const same =
              prev?.kind === 'spaceship' &&
              prev.period === period &&
              prev.dx === dx &&
              prev.dy === dy
            found = {
              kind: 'spaceship',
              period,
              dx,
              dy,
              since: same ? prev.since : prevShape.generation,
            }
          }
        }
        remember(this.seenShapes, shape, { generation: g, x, y })
      }
    }

    if (found) {
      this.behaviour = found
      this.behaviourCheckedAt = g
    } else if (this.behaviour) {
      // Keep a periodic verdict until a full period passes without it being confirmed.
      const period = 'period' in this.behaviour ? this.behaviour.period : 1
      if (g - this.behaviourCheckedAt > period) this.behaviour = null
    }
  }

  // ---- running ------------------------------------------------------------

  play() {
    if (this.running) return
    this.running = true
    this.lastTime = performance.now()
    this.backlog = 0
    this.frame = requestAnimationFrame(this.loop)
    this.emit()
  }

  pause() {
    if (!this.running) return
    this.running = false
    cancelAnimationFrame(this.frame)
    this.emit()
  }

  toggle() {
    if (this.running) this.pause()
    else this.play()
  }

  setSpeed(speed: number) {
    this.speed = Math.min(SPEED_MAX, Math.max(SPEED_MIN, Math.round(speed)))
    this.emit()
  }

  private loop = (now: number) => {
    if (!this.running) return
    this.backlog += ((now - this.lastTime) / 1000) * this.speed
    this.lastTime = now
    const ticks = Math.min(Math.floor(this.backlog), MAX_TICKS_PER_FRAME)
    // Drop whatever backlog we couldn't afford rather than trying to catch up later.
    this.backlog = ticks === MAX_TICKS_PER_FRAME ? 0 : this.backlog - ticks
    if (ticks > 0) {
      for (let i = 0; i < ticks; i++) this.tickOnce()
      this.emit()
    }
    this.frame = requestAnimationFrame(this.loop)
  }

  /** Advances `n` generations by hand. */
  step(n = 1) {
    for (let i = 0; i < n; i++) this.tickOnce()
    this.emit()
  }

  // ---- editing ------------------------------------------------------------

  setCell(x: number, y: number, alive: boolean) {
    if (this.universe.get(x, y) === alive) return
    this.universe.set(x, y, alive)
    this.branch()
    this.emit()
  }

  getCell(x: number, y: number): boolean {
    return this.universe.get(x, y)
  }

  clear() {
    this.universe.clear()
    this.patternName = null
    this.patternId = null
    this.startOver()
    this.emit()
  }

  randomize(density = 0.25) {
    this.universe.randomize(Math.floor(Math.random() * 2 ** 32), density)
    this.patternName = null
    this.patternId = null
    this.startOver()
    this.emit()
  }

  /** Clears the grid and centres the pattern. Throws with a readable message on bad RLE. */
  loadRle(rle: string, meta?: { id?: string; name?: string }): string | null {
    const parsedName = this.universe.load_rle_centered(rle) ?? null
    const name = meta?.name ?? parsedName
    this.patternName = name
    this.patternId = meta?.id ?? null
    this.startOver()
    this.emit()
    return name
  }

  /** Records that the grid now matches a saved pattern (after saving it). */
  markSaved(id: string, name: string) {
    this.patternId = id
    this.patternName = name
    this.emit()
  }

  /** Forgets which saved pattern the grid came from (e.g. after deleting it). */
  detachPattern() {
    this.patternId = null
    this.emit()
  }

  /** Reads an RLE pattern without loading it. Throws with a readable message on bad RLE. */
  parse(rle: string): ParsedRle {
    const p = this.engine.mod.parse_rle(rle)
    try {
      return {
        name: p.name ?? null,
        width: p.width,
        height: p.height,
        rule: p.rule ?? null,
        cells: p.cells,
      }
    } finally {
      p.free()
    }
  }

  /** What saving the current grid needs: RLE plus size and population. */
  describeGrid(name?: string) {
    const bounds = this.universe.bounds()
    return {
      rle: this.toRle(name),
      rule: this.universe.rule,
      width: bounds?.[2] ?? 0,
      height: bounds?.[3] ?? 0,
      population: this.universe.population,
    }
  }

  toRle(name?: string): string {
    return this.universe.to_rle(name ?? this.patternName ?? undefined)
  }

  /** Throws on an invalid rule. Changing the rule starts a new branch of the timeline. */
  setRule(rule: string) {
    if (rule === this.universe.rule) return
    this.universe.set_rule(rule)
    this.branch()
    this.emit()
  }

  /** Changing the edges starts a new branch of the timeline. */
  setWrap(wrap: boolean) {
    if (wrap === this.universe.wrap) return
    this.universe.wrap = wrap
    this.branch()
    this.emit()
  }

  /** Changes the grid size, keeping the pattern centred where it fits. */
  resize(width: number, height: number) {
    const rle = this.universe.population > 0 ? this.universe.to_rle(undefined) : null
    const rule = this.universe.rule
    this.universe.resize(width, height)
    this.universe.clear()
    if (rle) this.universe.load_rle_centered(rle)
    this.universe.set_rule(rule)
    this.startOver()
    this.emit()
  }

  destroy() {
    this.running = false
    cancelAnimationFrame(this.frame)
    this.listeners.clear()
    this.universe.free()
  }
}
