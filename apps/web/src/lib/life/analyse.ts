/*
 * Runs a pattern off screen and reports what it does: population over time,
 * and whether it settles into a still life, an oscillator or a spaceship.
 * Uses a LifeSession, so the detection is the same as in the simulator.
 */
import {
  type Behaviour,
  type HistoryPoint,
  LifeSession,
} from '~/routes/_authenticated/_app/simulator/-components/lifeSession'

import type { Engine } from './patterns'

export interface AnalysisOptions {
  generations: number
  width: number
  height: number
  wrap: boolean
  /** Overrides the rule the RLE names. */
  rule?: string
  /** Stop early once a still life, oscillator, spaceship or empty grid has held this long. */
  stopWhenSettledFor?: number
  onProgress?: (generation: number) => void
  signal?: AbortSignal
}

export interface AnalysisResult {
  history: HistoryPoint[]
  behaviour: Behaviour | null
  initialPopulation: number
  finalPopulation: number
  peak: { generation: number; population: number }
  low: { generation: number; population: number }
  generations: number
  rule: string
  /** Bounding box at the start and at the end, or null when empty. */
  startBounds: { width: number; height: number } | null
  endBounds: { width: number; height: number } | null
  stoppedEarly: boolean
  /** Cells reached the edge of a non-wrapping grid, which can change the outcome. */
  touchedEdge: boolean
}

const CHUNK = 32
/** The session keeps this many population points; longer runs lose the start of the chart. */
export const MAX_ANALYSIS_GENERATIONS = 5000

/** Yields to the browser between chunks so the page stays responsive. */
const nextFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

export async function analysePattern(
  engine: Engine,
  rle: string,
  options: AnalysisOptions,
): Promise<AnalysisResult> {
  const session = new LifeSession(engine, options.width, options.height)
  try {
    session.loadRle(rle)
    session.setWrap(options.wrap)
    if (options.rule) session.setRule(options.rule)
    const first = session.getSnapshot()
    let touchedEdge = false
    const checkEdge = () => {
      if (options.wrap || touchedEdge) return
      const b = session.universe.bounds()
      if (!b) return
      const [x = 0, y = 0, w = 0, h = 0] = b
      if (x === 0 || y === 0 || x + w >= options.width || y + h >= options.height)
        touchedEdge = true
    }
    let stoppedEarly = false
    while (session.universe.generation < options.generations) {
      if (options.signal?.aborted) throw new DOMException('Stopped', 'AbortError')
      const n = Math.min(CHUNK, options.generations - session.universe.generation)
      session.step(n)
      checkEdge()
      options.onProgress?.(session.universe.generation)
      const b = session.getSnapshot().behaviour
      if (
        options.stopWhenSettledFor &&
        b &&
        session.universe.generation - b.since >= options.stopWhenSettledFor
      ) {
        stoppedEarly = true
        break
      }
      await nextFrame()
    }
    const snap = session.getSnapshot()
    const history = snap.history.slice()
    let peak = history[0] ?? { generation: 0, population: 0 }
    let low = peak
    for (const p of history) {
      if (p.population > peak.population) peak = p
      if (p.population < low.population) low = p
    }
    return {
      history,
      behaviour: snap.behaviour,
      initialPopulation: first.population,
      finalPopulation: snap.population,
      peak,
      low,
      generations: snap.generation,
      rule: snap.rule,
      startBounds: first.bounds,
      endBounds: snap.bounds,
      stoppedEarly,
      touchedEdge,
    }
  } finally {
    session.destroy()
  }
}
