import * as React from 'react'

import type { HistoryPoint } from './lifeSession'

const HEIGHT = 128
const PAD = { top: 8, right: 12, bottom: 20, left: 44 }

/** Rounds a maximum up to a tidy axis value (1, 2, 2.5 or 5 × 10ⁿ). */
function niceMax(value: number): number {
  if (value <= 4) return 4
  const exp = 10 ** Math.floor(Math.log10(value))
  for (const m of [1, 2, 2.5, 5, 10]) {
    if (m * exp >= value) return m * exp
  }
  return 10 * exp
}

/**
 * Population over generations: one series, so no legend. A 2px brand line on
 * recessive gridlines, with a crosshair and tooltip on hover.
 */
export function PopulationChart({
  history,
  current,
  onSeek,
}: {
  history: readonly HistoryPoint[]
  /** The generation on the grid; marked on the chart when it isn't the latest. */
  current?: number
  /** Called with a generation when the chart is clicked. */
  onSeek?: (generation: number) => void
}) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(0)
  const [hoverIndex, setHoverIndex] = React.useState<number | null>(null)

  React.useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const plotW = Math.max(0, width - PAD.left - PAD.right)
  const plotH = HEIGHT - PAD.top - PAD.bottom

  const points = history

  const first = points[0]?.generation ?? 0
  const last = points[points.length - 1]?.generation ?? 0
  const span = Math.max(1, last - first)
  const maxPop = points.reduce((m, p) => Math.max(m, p.population), 0)
  const yMax = niceMax(maxPop)

  const xOf = (g: number) => PAD.left + ((g - first) / span) * plotW
  const yOf = (p: number) => PAD.top + plotH - (p / yMax) * plotH

  const path = (() => {
    if (!points.length || plotW <= 0) return ''
    // At most ~2 points per pixel: keep each bucket's min and max so spikes survive.
    const bucket = Math.max(1, Math.floor(points.length / (plotW * 2)))
    let d = ''
    for (let i = 0; i < points.length; i += bucket) {
      const slice = points.slice(i, i + bucket)
      let lo = slice[0] as HistoryPoint
      let hi = lo
      for (const p of slice) {
        if (p.population < lo.population) lo = p
        if (p.population > hi.population) hi = p
      }
      for (const p of lo.generation <= hi.generation ? [lo, hi] : [hi, lo]) {
        d += `${d ? 'L' : 'M'}${xOf(p.generation).toFixed(1)},${yOf(p.population).toFixed(1)}`
      }
    }
    return d
  })()

  const yTicks = [0, yMax / 2, yMax]
  const hovered = hoverIndex !== null ? points[hoverIndex] : undefined

  /** Index of the point nearest the pointer, by generation. */
  const nearestIndex = (clientX: number, svg: SVGSVGElement): number | null => {
    if (!points.length || plotW <= 0) return null
    const rect = svg.getBoundingClientRect()
    const g = first + ((clientX - rect.left - PAD.left) / plotW) * span
    // Points are sorted by generation; binary search for the nearest.
    let lo = 0
    let hi = points.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if ((points[mid]?.generation ?? 0) < g) lo = mid + 1
      else hi = mid
    }
    const prev = points[lo - 1]
    return prev && Math.abs(prev.generation - g) < Math.abs((points[lo]?.generation ?? 0) - g)
      ? lo - 1
      : lo
  }

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    setHoverIndex(nearestIndex(event.clientX, event.currentTarget))
  }

  const onClick = (event: React.MouseEvent<SVGSVGElement>) => {
    const i = nearestIndex(event.clientX, event.currentTarget)
    const point = i === null ? undefined : points[i]
    if (point && onSeek) onSeek(point.generation)
  }

  return (
    <div ref={containerRef} className="relative w-full" style={{ height: HEIGHT }}>
      {width > 0 ? (
        // biome-ignore lint/a11y/useKeyWithClickEvents: the timeline slider is the keyboard way to seek
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`Population over generations ${first} to ${last}. Current population ${points[points.length - 1]?.population ?? 0}, peak ${maxPop}.`}
          onPointerMove={onPointerMove}
          onPointerLeave={() => setHoverIndex(null)}
          onClick={onClick}
          style={{ cursor: onSeek ? 'pointer' : undefined }}
          className="block"
        >
          {yTicks.map((t) => (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={PAD.left + plotW}
                y1={yOf(t)}
                y2={yOf(t)}
                className="stroke-border"
                strokeWidth={1}
              />
              <text
                x={PAD.left - 8}
                y={yOf(t)}
                dy="0.32em"
                textAnchor="end"
                className="fill-muted-foreground text-[11px] tabular-nums"
              >
                {t.toLocaleString()}
              </text>
            </g>
          ))}
          <text
            x={PAD.left}
            y={HEIGHT - 4}
            className="fill-muted-foreground text-[11px] tabular-nums"
          >
            gen {first.toLocaleString()}
          </text>
          <text
            x={PAD.left + plotW}
            y={HEIGHT - 4}
            textAnchor="end"
            className="fill-muted-foreground text-[11px] tabular-nums"
          >
            gen {last.toLocaleString()}
          </text>

          <path
            d={path}
            fill="none"
            stroke="var(--brand)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {current !== undefined && current < last && current >= first ? (
            <line
              x1={xOf(current)}
              x2={xOf(current)}
              y1={PAD.top}
              y2={PAD.top + plotH}
              stroke="var(--brand)"
              strokeWidth={1.5}
            />
          ) : null}

          {hovered ? (
            <g>
              <line
                x1={xOf(hovered.generation)}
                x2={xOf(hovered.generation)}
                y1={PAD.top}
                y2={PAD.top + plotH}
                className="stroke-muted-foreground"
                strokeWidth={1}
                strokeDasharray="2 3"
              />
              <circle
                cx={xOf(hovered.generation)}
                cy={yOf(hovered.population)}
                r={4}
                fill="var(--brand)"
                stroke="var(--background)"
                strokeWidth={2}
              />
            </g>
          ) : null}
        </svg>
      ) : null}

      {hovered ? (
        <div
          className="pointer-events-none absolute top-0 rounded-md border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-sm tabular-nums"
          style={{
            left: Math.min(Math.max(0, xOf(hovered.generation) + 8), Math.max(0, width - 150)),
          }}
        >
          <div className="text-muted-foreground">
            Generation {hovered.generation.toLocaleString()}
          </div>
          <div className="font-medium">{hovered.population.toLocaleString()} cells</div>
        </div>
      ) : null}
    </div>
  )
}
