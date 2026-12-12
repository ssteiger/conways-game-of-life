import type { Behaviour } from './lifeSession'

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

/** Spaceship speed in the usual notation: c/4, c/2, 2c/5… */
export function speedLabel(cells: number, period: number): string {
  const d = gcd(cells, period)
  const n = cells / d
  const p = period / d
  if (p === 1) return n === 1 ? 'c' : `${n}c`
  return `${n === 1 ? '' : n}c/${p}`
}

/** Arrow for a direction of travel; y grows downwards on the grid. */
function arrow(dx: number, dy: number): string {
  const sx = Math.sign(dx)
  const sy = Math.sign(dy)
  const arrows: Record<string, string> = {
    '1,0': '→',
    '-1,0': '←',
    '0,1': '↓',
    '0,-1': '↑',
    '1,1': '↘',
    '-1,1': '↙',
    '1,-1': '↗',
    '-1,-1': '↖',
  }
  return arrows[`${sx},${sy}`] ?? ''
}

/** A short title and a detail line for the behaviour stat. */
export function describeBehaviour(b: Behaviour | null): { title: string; detail: string } {
  if (!b) return { title: 'Evolving', detail: 'No repeat found yet' }
  const since = `since gen ${b.since.toLocaleString()}`
  switch (b.kind) {
    case 'empty':
      return { title: 'Died out', detail: `at gen ${b.since.toLocaleString()}` }
    case 'still':
      return { title: 'Still life', detail: since }
    case 'oscillator':
      return { title: 'Oscillator', detail: `period ${b.period}, ${since}` }
    case 'spaceship': {
      const cells = Math.max(Math.abs(b.dx), Math.abs(b.dy))
      const heading = b.dx && b.dy ? 'diagonal' : 'orthogonal'
      return {
        title: 'Spaceship',
        detail: `${speedLabel(cells, b.period)} ${heading} ${arrow(b.dx, b.dy)}, period ${b.period}`,
      }
    }
  }
}
