/* Random starting soups, and reading rules typed by hand. */

/** Same seed, same numbers: so every panel starts from an identical soup. */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A random square of cells, as RLE without a rule line. */
export function soupRle(size: number, density: number, seed: number): string {
  const random = mulberry32(seed)
  const rows: string[] = []
  for (let y = 0; y < size; y++) {
    let row = ''
    let run = 0
    let state = ''
    const flush = () => {
      if (run) row += (run > 1 ? String(run) : '') + state
    }
    for (let x = 0; x < size; x++) {
      const s = random() < density ? 'o' : 'b'
      if (s === state) run++
      else {
        flush()
        state = s
        run = 1
      }
    }
    if (state === 'o') flush()
    rows.push(row)
  }
  return `x = ${size}, y = ${size}\n${rows.join('$')}!`
}

/** "b36/s23" → "B36/S23"; null when it isn't B/S notation. */
export function normaliseRule(text: string): string | null {
  const m = text
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .match(/^B([0-8]*)\/S([0-8]*)$/)
  if (!m) return null
  const digits = (s: string) => [...new Set(s)].sort().join('')
  return `B${digits(m[1] ?? '')}/S${digits(m[2] ?? '')}`
}
