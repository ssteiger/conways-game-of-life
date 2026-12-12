import * as React from 'react'

import type { AnalysisResult } from '~/lib/life/analyse'

export interface Challenge {
  id: string
  title: string
  level: 'Easy' | 'Medium' | 'Hard'
  goal: string
  hint: string
  /** How far to run the drawing before judging it. */
  generations: number
  /** Most cells you may draw, if limited. */
  maxCells?: number
  /** Null when solved, or what is missing. */
  check: (r: AnalysisResult) => string | null
}

const kind = (r: AnalysisResult) => r.behaviour?.kind ?? 'evolving'

export const CHALLENGES: Challenge[] = [
  {
    id: 'hold-still',
    title: 'Hold still',
    level: 'Easy',
    goal: 'Draw a still life of at least 6 cells: a pattern that never changes.',
    hint: 'Every live cell needs 2 or 3 live neighbours, and no dead cell may have exactly 3. Try a ring.',
    generations: 20,
    check: (r) => {
      if (r.initialPopulation < 6) return 'Use at least 6 cells.'
      if (r.behaviour?.kind === 'still' && r.behaviour.since === 0) return null
      return 'It changed after the first generation, so it is not a still life.'
    },
  },
  {
    id: 'blink',
    title: 'Blink',
    level: 'Easy',
    goal: 'Draw an oscillator with period 2: it returns to its starting shape every other generation.',
    hint: 'Three cells in a row is the smallest. Can you find another?',
    generations: 20,
    check: (r) => {
      const b = r.behaviour
      if (b?.kind === 'oscillator' && b.period === 2 && b.since === 0) return null
      if (b?.kind === 'oscillator' && b.since === 0)
        return `That oscillates with period ${b.period}, not 2.`
      return 'It did not come back to the shape you drew two generations later.'
    },
  },
  {
    id: 'set-sail',
    title: 'Set sail',
    level: 'Easy',
    goal: 'Draw a spaceship: a pattern that travels across the grid, keeping its shape.',
    hint: 'The glider has five cells and moves one cell diagonally every four generations.',
    generations: 60,
    check: (r) => {
      const b = r.behaviour
      if (b?.kind === 'spaceship' && b.since === 0) return null
      if (b?.kind === 'spaceship')
        return 'Something flies off, but your drawing itself has to be the spaceship.'
      return 'Its shape did not reappear somewhere else.'
    },
  },
  {
    id: 'vanish',
    title: 'Vanishing act',
    level: 'Medium',
    goal: 'Draw at least 12 cells that die out completely.',
    hint: 'Cells with fewer than 2 neighbours die. Crowds with more than 3 die too.',
    generations: 300,
    check: (r) => {
      if (r.initialPopulation < 12) return 'Use at least 12 cells.'
      if (kind(r) === 'empty') return null
      return 'Some cells were still alive at the end.'
    },
  },
  {
    id: 'three-beats',
    title: 'Three beats',
    level: 'Medium',
    goal: 'Draw an oscillator with period 3.',
    hint: 'The pulsar is one, with 48 cells and four-fold symmetry. Start from a cross of bars.',
    generations: 30,
    check: (r) => {
      const b = r.behaviour
      if (b?.kind === 'oscillator' && b.period === 3 && b.since === 0) return null
      if (b?.kind === 'oscillator' && b.since === 0)
        return `That oscillates with period ${b.period}, not 3.`
      return 'It did not come back to the shape you drew three generations later.'
    },
  },
  {
    id: 'boom',
    title: 'Population boom',
    level: 'Medium',
    goal: 'Start with at most 12 cells and reach 200 live cells at some point.',
    hint: 'Small, lopsided shapes tend to grow before they settle. Try an L or a T with an extra cell.',
    generations: 1000,
    maxCells: 12,
    check: (r) =>
      r.peak.population >= 200
        ? null
        : `It peaked at ${r.peak.population.toLocaleString()} cells. You need 200.`,
  },
  {
    id: 'long-fuse',
    title: 'Long fuse',
    level: 'Hard',
    goal: 'Draw at most 10 cells that keep changing for at least 500 generations.',
    hint: 'Patterns like this are called methuselahs. The R-pentomino has only five cells.',
    generations: 700,
    maxCells: 10,
    check: (r) => {
      const b = r.behaviour
      if (!b && r.generations >= 500) return null
      if (b && b.since >= 500) return null
      return b
        ? `It settled at generation ${b.since.toLocaleString()}. You need 500.`
        : 'It stopped too early.'
    },
  },
]

// ---------------------------------------------------------------------------
// Progress, kept in this browser.

export interface ChallengeProgress {
  [id: string]: { solvedAt: string; cells: number; rle: string }
}

const KEY = 'challenge-progress'
const listeners = new Set<() => void>()
let cache: ChallengeProgress | null = null
const EMPTY: ChallengeProgress = {}

function read(): ChallengeProgress {
  if (cache) return cache
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? '{}') as ChallengeProgress
  } catch {
    cache = {}
  }
  return cache
}

function write(next: ChallengeProgress) {
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Private windows: progress lasts until the page closes.
  }
  for (const l of listeners) l()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useChallengeProgress(): ChallengeProgress {
  return React.useSyncExternalStore(subscribe, read, () => EMPTY)
}

/** Records a solution, keeping the one with the fewest cells. */
export function recordSolution(id: string, cells: number, rle: string) {
  const all = read()
  const prev = all[id]
  if (prev && prev.cells <= cells) return
  write({ ...all, [id]: { solvedAt: new Date().toISOString(), cells, rle } })
}

export function resetProgress() {
  write({})
}
