import { beforeAll, describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import * as mod from '@vibe-coding-boilerplate/life-engine'

import { BUILTIN_PATTERNS } from './builtinPatterns'
import { LifeSession } from './lifeSession'

let engine: { mod: typeof mod; memory: WebAssembly.Memory }

beforeAll(async () => {
  const wasmPath = fileURLToPath(
    import.meta.resolve('@vibe-coding-boilerplate/life-engine/life_engine_bg.wasm'),
  )
  const output = await mod.default({ module_or_path: readFileSync(wasmPath) })
  engine = { mod, memory: output.memory }
})

function sessionWith(id: string, width = 64, height = 64) {
  const s = new LifeSession(engine, width, height)
  const p = BUILTIN_PATTERNS.find((x) => x.id === id)
  if (!p) throw new Error(`no pattern ${id}`)
  s.loadRle(p.rle, { id, name: p.name })
  return s
}

describe('behaviour detection', () => {
  test('block is a still life', () => {
    const s = sessionWith('block')
    s.step(2)
    expect(s.getSnapshot().behaviour).toEqual({ kind: 'still', since: 0 })
  })

  test('pulsar is a period 3 oscillator', () => {
    const s = sessionWith('pulsar')
    s.step(10)
    expect(s.getSnapshot().behaviour).toMatchObject({ kind: 'oscillator', period: 3, since: 0 })
  })

  test('pentadecathlon has period 15', () => {
    const s = sessionWith('pentadecathlon')
    s.step(40)
    expect(s.getSnapshot().behaviour).toMatchObject({ kind: 'oscillator', period: 15 })
  })

  test('glider is a c/4 diagonal spaceship', () => {
    const s = sessionWith('glider')
    s.step(12)
    expect(s.getSnapshot().behaviour).toMatchObject({ kind: 'spaceship', period: 4, dx: 1, dy: 1 })
  })

  test('lightweight spaceship moves orthogonally at c/2', () => {
    const s = sessionWith('lwss')
    s.step(12)
    const b = s.getSnapshot().behaviour
    expect(b).toMatchObject({ kind: 'spaceship', period: 4, dy: 0 })
    expect(Math.abs((b as { dx: number }).dx)).toBe(2)
  })

  test('diehard dies out at generation 130', () => {
    const s = sessionWith('diehard', 80, 80)
    s.setWrap(false)
    s.step(140)
    expect(s.getSnapshot().behaviour).toEqual({ kind: 'empty', since: 130 })
  })

  test('the gun is not mistaken for anything periodic', () => {
    const s = sessionWith('gosper-glider-gun', 120, 80)
    s.setWrap(false)
    s.step(100)
    expect(s.getSnapshot().behaviour).toBeNull()
  })
})

describe('timeline', () => {
  test('rewinding and replaying gives the same states', () => {
    const s = sessionWith('acorn', 120, 120)
    const states: string[] = []
    for (let i = 0; i <= 100; i++) {
      states.push(s.universe.state_hash())
      if (i < 100) s.step()
    }
    for (const g of [0, 1, 31, 32, 33, 77, 99, 100, 64, 5]) {
      s.seek(g)
      expect(s.getSnapshot().generation).toBe(g)
      expect(s.universe.state_hash()).toBe(states[g] as string)
    }
    expect(s.getSnapshot().frontier).toBe(100)
    expect(s.getSnapshot().history).toHaveLength(101)
  })

  test('stepping back and playing forward keeps the frontier', () => {
    const s = sessionWith('r-pentomino')
    s.step(50)
    s.stepBack()
    s.stepBack()
    expect(s.getSnapshot().generation).toBe(48)
    s.step(5)
    expect(s.getSnapshot().generation).toBe(53)
    expect(s.getSnapshot().frontier).toBe(53)
    expect(s.getSnapshot().history.at(-1)?.generation).toBe(53)
  })

  test('editing while rewound starts a new branch from there', () => {
    const s = sessionWith('r-pentomino')
    s.step(60)
    s.seek(20)
    const before = s.universe.state_hash()
    s.setCell(0, 0, true)
    const snap = s.getSnapshot()
    expect(snap.frontier).toBe(20)
    expect(snap.history.at(-1)).toEqual({ generation: 20, population: s.universe.population })
    // Earlier states are still reachable and unchanged.
    s.step(5)
    s.seek(20)
    expect(s.universe.get(0, 0)).toBe(true)
    expect(s.universe.state_hash()).not.toBe(before)
    s.seek(10)
    expect(s.getSnapshot().generation).toBe(10)
  })

  test('loading a pattern resets the timeline', () => {
    const s = sessionWith('acorn')
    s.step(40)
    const p = BUILTIN_PATTERNS.find((x) => x.id === 'glider')
    s.loadRle(p?.rle ?? '')
    const snap = s.getSnapshot()
    expect(snap.generation).toBe(0)
    expect(snap.frontier).toBe(0)
    expect(snap.history).toEqual([{ generation: 0, population: 5 }])
  })
})

describe('describeBehaviour', async () => {
  const { describeBehaviour, speedLabel } = await import('./describeBehaviour')
  test('speeds', () => {
    expect(speedLabel(1, 4)).toBe('c/4')
    expect(speedLabel(2, 4)).toBe('c/2')
    expect(speedLabel(2, 5)).toBe('2c/5')
    expect(speedLabel(1, 1)).toBe('c')
  })
  test('glider text', () => {
    expect(describeBehaviour({ kind: 'spaceship', period: 4, dx: 1, dy: 1, since: 0 }).detail).toBe(
      'c/4 diagonal ↘, period 4',
    )
    expect(describeBehaviour(null).title).toBe('Evolving')
  })
})
