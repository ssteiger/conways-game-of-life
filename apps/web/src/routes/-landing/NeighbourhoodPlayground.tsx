import { cn } from '@conways-game-of-life/ui'
import * as React from 'react'

/** Index 4 is the centre cell; the other eight are its neighbours. */
const START = [false, true, false, false, true, true, false, false, false]

function outcome(alive: boolean, neighbours: number) {
  if (alive) {
    if (neighbours < 2)
      return { next: false, rule: 'Underpopulation', text: 'Fewer than two neighbours: it dies.' }
    if (neighbours > 3)
      return { next: false, rule: 'Overpopulation', text: 'More than three neighbours: it dies.' }
    return { next: true, rule: 'Survival', text: 'Two or three neighbours: it lives on.' }
  }
  if (neighbours === 3)
    return { next: true, rule: 'Birth', text: 'Exactly three neighbours: a cell is born.' }
  return { next: false, rule: 'Stays empty', text: 'Birth needs exactly three neighbours.' }
}

/**
 * A 3×3 neighbourhood to click on. It shows how many live neighbours the
 * centre cell has and which of the four rules decides its next generation.
 */
export function NeighbourhoodPlayground() {
  const [cells, setCells] = React.useState(START)
  const centre = cells[4] ?? false
  const neighbours = cells.filter((alive, i) => alive && i !== 4).length
  const result = outcome(centre, neighbours)

  const toggle = (i: number) =>
    setCells((prev) => prev.map((alive, j) => (j === i ? !alive : alive)))

  return (
    <div className="bg-card flex flex-col gap-6 rounded-xl border p-6 sm:flex-row sm:items-center">
      <div className="flex items-center gap-5">
        <fieldset className="grid grid-cols-3 gap-1.5" aria-label="Neighbourhood">
          {cells.map((alive, i) => (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: the nine cells never move
              key={i}
              type="button"
              aria-pressed={alive}
              aria-label={`${i === 4 ? 'Centre cell' : `Neighbour ${i < 4 ? i + 1 : i}`}, ${alive ? 'alive' : 'empty'}`}
              onClick={() => toggle(i)}
              className={cn(
                'size-11 rounded-md border transition-colors',
                i === 4 && 'ring-brand/60 ring-2 ring-offset-2 ring-offset-[var(--card)]',
                alive ? 'bg-brand border-brand' : 'bg-muted hover:bg-accent',
              )}
            />
          ))}
        </fieldset>
        <span aria-hidden className="text-muted-foreground text-xl">
          →
        </span>
        <div
          aria-hidden
          className={cn(
            'size-11 rounded-md border transition-colors',
            result.next ? 'bg-brand border-brand' : 'bg-muted',
          )}
        />
      </div>
      <div className="space-y-1.5" aria-live="polite">
        <p className="text-muted-foreground text-sm">
          Centre is {centre ? 'alive' : 'empty'}, with{' '}
          <span className="text-foreground font-medium tabular-nums">{neighbours}</span> live{' '}
          {neighbours === 1 ? 'neighbour' : 'neighbours'}
        </p>
        <p className="text-lg font-medium">{result.rule}</p>
        <p className="text-muted-foreground text-sm">{result.text}</p>
        <p className="text-muted-foreground pt-1 text-sm">
          Click any cell to change the neighbourhood.
        </p>
      </div>
    </div>
  )
}
