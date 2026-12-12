import { beforeAll, describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import * as mod from '@conways-game-of-life/life-engine'

import { CHALLENGES } from '~/routes/_authenticated/_app/challenges/-challenges'
import { BUILTIN_PATTERNS } from '~/routes/_authenticated/_app/simulator/-components/builtinPatterns'
import { analysePattern } from './analyse'
import type { Engine } from './patterns'
import { normaliseRule, soupRle } from './soup'

let engine: Engine

beforeAll(async () => {
  // Analysis never plays, but destroying a session cancels its (unused) animation frame.
  globalThis.cancelAnimationFrame ??= () => {}
  const wasmPath = fileURLToPath(
    import.meta.resolve('@conways-game-of-life/life-engine/life_engine_bg.wasm'),
  )
  const output = await mod.default({ module_or_path: readFileSync(wasmPath) })
  engine = { mod, memory: output.memory }
})

const rleOf = (id: string) => {
  const p = BUILTIN_PATTERNS.find((x) => x.id === id)
  if (!p) throw new Error(`no pattern ${id}`)
  return p.rle
}

async function judge(challengeId: string, rle: string) {
  const c = CHALLENGES.find((x) => x.id === challengeId)
  if (!c) throw new Error(`no challenge ${challengeId}`)
  const result = await analysePattern(engine, rle, {
    generations: c.generations,
    width: 300,
    height: 300,
    wrap: false,
    rule: 'B3/S23',
    stopWhenSettledFor: 30,
  })
  return c.check(result)
}

describe('analysePattern', () => {
  test('the R-pentomino settles after a long time', async () => {
    const r = await analysePattern(engine, rleOf('r-pentomino'), {
      generations: 2000,
      width: 400,
      height: 400,
      wrap: false,
      stopWhenSettledFor: 200,
    })
    expect(r.initialPopulation).toBe(5)
    expect(r.peak.population).toBeGreaterThan(200)
    expect(r.behaviour).not.toBeNull()
    expect(r.behaviour?.since ?? 0).toBeGreaterThan(1000)
    expect(r.stoppedEarly).toBe(true)
  })

  test('a rule override applies', async () => {
    const r = await analysePattern(engine, rleOf('blinker'), {
      generations: 10,
      width: 50,
      height: 50,
      wrap: false,
      rule: 'B3/S012345678',
    })
    expect(r.rule).toBe('B3/S012345678')
    expect(r.finalPopulation).toBeGreaterThan(3)
  })
})

describe('challenges', () => {
  test('known answers pass', async () => {
    expect(await judge('hold-still', rleOf('beehive'))).toBeNull()
    expect(await judge('blink', rleOf('toad'))).toBeNull()
    expect(await judge('set-sail', rleOf('glider'))).toBeNull()
    expect(await judge('three-beats', rleOf('pulsar'))).toBeNull()
    expect(await judge('long-fuse', rleOf('r-pentomino'))).toBeNull()
    expect(await judge('boom', rleOf('r-pentomino'))).toBeNull()
    // Two cells far apart die at once: 12 of them in a sparse row.
    expect(await judge('vanish', 'x = 47, y = 1\no3bo3bo3bo3bo3bo3bo3bo3bo3bo3bo3bo!')).toBeNull()
  })

  test('wrong answers say why', async () => {
    expect(await judge('hold-still', rleOf('block'))).toMatch(/at least 6/)
    expect(await judge('blink', rleOf('pulsar'))).toMatch(/period 3/)
    expect(await judge('set-sail', rleOf('blinker'))).not.toBeNull()
    expect(await judge('long-fuse', rleOf('blinker'))).not.toBeNull()
    expect(await judge('vanish', rleOf('pulsar'))).not.toBeNull()
  })
})

describe('soup and rules', () => {
  test('the same seed gives the same soup, and the engine reads it', () => {
    const a = soupRle(40, 0.35, 42)
    expect(soupRle(40, 0.35, 42)).toBe(a)
    expect(soupRle(40, 0.35, 43)).not.toBe(a)
    const parsed = mod.parse_rle(a)
    const live = parsed.cells.length / 2
    parsed.free()
    expect(live).toBeGreaterThan(40 * 40 * 0.25)
    expect(live).toBeLessThan(40 * 40 * 0.45)
  })

  test('rules typed by hand are tidied or refused', () => {
    expect(normaliseRule(' b63/s32 ')).toBe('B36/S23')
    expect(normaliseRule('B2/S')).toBe('B2/S')
    expect(normaliseRule('23/3')).toBeNull()
    expect(normaliseRule('B9/S2')).toBeNull()
  })
})
