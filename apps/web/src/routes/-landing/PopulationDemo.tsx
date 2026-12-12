import * as React from 'react'

import { LiveGrid } from './LiveGrid'

const MAX_POINTS = 1200

/**
 * The R-pentomino running next to its population curve, the same pairing the
 * simulator shows under the grid. Five cells grow into a few hundred before
 * the pattern settles around generation 1,103.
 */
export function PopulationDemo({ rle }: { rle: string }) {
  const [points, setPoints] = React.useState<number[]>([])
  const [generation, setGeneration] = React.useState(0)

  const onTick = React.useCallback((g: number, population: number) => {
    setGeneration(g)
    setPoints((prev) => (g === 0 ? [population] : [...prev.slice(-MAX_POINTS + 1), population]))
  }, [])

  const peak = Math.max(1, ...points)
  const current = points.at(-1) ?? 0
  const width = 400
  const height = 120
  const path = points
    .map((p, i) => {
      const x = (i / (MAX_POINTS - 1)) * width
      const y = height - (p / Math.max(peak, 200)) * (height - 8)
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <div className="overflow-hidden rounded-xl border bg-[oklch(0.16_0.02_270)] text-white">
      <LiveGrid
        rle={rle}
        cols={160}
        rows={100}
        speed={40}
        resetAfter={1150}
        onTick={onTick}
        className="aspect-[16/10] w-full"
        label="The R-pentomino growing from five cells into a large, chaotic pattern"
      />
      <div className="grid grid-cols-3 gap-4 border-t border-white/10 px-5 py-4 text-sm">
        <Stat label="Generation" value={generation} />
        <Stat label="Live cells" value={current} />
        <Stat label="Peak" value={points.length ? peak : 0} />
      </div>
      <div className="px-5 pb-5">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="h-24 w-full"
          role="img"
          aria-label="Population over time"
        >
          <path d={path} fill="none" stroke="oklch(0.72 0.17 279)" strokeWidth="1.5" />
        </svg>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-white/60">{label}</div>
      <div className="font-mono text-base tabular-nums">{value.toLocaleString()}</div>
    </div>
  )
}
