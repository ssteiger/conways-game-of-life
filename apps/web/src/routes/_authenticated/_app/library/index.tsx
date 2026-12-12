import { Button, Input, Skeleton, cn } from '@conways-game-of-life/ui'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { ClipboardCopyIcon, PlayIcon, SearchIcon } from 'lucide-react'
import * as React from 'react'
import { toast } from 'sonner'

import { EmptyState, PageHeader } from '~/lib/components/PageChrome'
import { setPendingPattern } from '~/lib/life/handoff'
import {
  PatternThumb,
  errorMessage,
  kindOf,
  measure,
  useEngine,
  usePatterns,
} from '~/lib/life/patterns'

import { PATTERN_KINDS } from '../simulator/-components/patternsApi'

const ALL = 'All'

function LibraryPage() {
  const navigate = useNavigate()
  const { engine } = useEngine()
  const { library, isLoading, offline, error } = usePatterns()
  const [search, setSearch] = React.useState('')
  const [kind, setKind] = React.useState<string>(ALL)

  const counts = new Map<string, number>()
  for (const p of library) counts.set(kindOf(p), (counts.get(kindOf(p)) ?? 0) + 1)
  const kinds = [ALL, ...PATTERN_KINDS.filter((k) => counts.get(k))]

  const q = search.trim().toLowerCase()
  const visible = library.filter(
    (p) =>
      (kind === ALL || kindOf(p) === kind) &&
      (!q ||
        p.name.toLowerCase().includes(q) ||
        p.kind.toLowerCase().includes(q) ||
        (p.description ?? '').toLowerCase().includes(q)),
  )

  const open = (p: (typeof library)[number]) => {
    setPendingPattern({ rle: p.rle, id: p.id, name: p.name, rule: p.rule })
    void navigate({ to: '/simulator' })
  }

  const copy = async (rle: string) => {
    try {
      await navigator.clipboard.writeText(rle)
      toast.success('Copied as RLE')
    } catch (e) {
      toast.error(`Could not copy: ${errorMessage(e)}`)
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <PageHeader
        title="Pattern library"
        description="Well-known patterns, from the smallest spaceship to the first gun. Open one to run it."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:w-72">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or description"
            aria-label="Search the library"
            className="pl-8"
          />
        </div>
        <fieldset className="flex flex-wrap gap-1">
          <legend className="sr-only">Filter by kind</legend>
          {kinds.map((k) => (
            <Button
              key={k}
              size="sm"
              variant={kind === k ? 'default' : 'outline'}
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
            >
              {k}
              <span className="text-xs opacity-60 tabular-nums">
                {k === ALL ? library.length : counts.get(k)}
              </span>
            </Button>
          ))}
        </fieldset>
      </div>

      {offline ? (
        <p className="text-sm text-muted-foreground">
          The pattern database could not be reached ({errorMessage(error)}), so only the built-in
          patterns are shown.
        </p>
      ) : null}

      {isLoading ? (
        <div className="grid gap-px border bg-border sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {[...Array(8).keys()].map((i) => (
            <div key={i} className="bg-background p-4">
              <Skeleton className="h-32" />
            </div>
          ))}
        </div>
      ) : !visible.length ? (
        <EmptyState title={q ? 'Nothing matches that search' : 'The library is empty'}>
          {q
            ? 'Try a shorter word, or another kind.'
            : 'Run the database migrations to seed it with the classic patterns.'}
        </EmptyState>
      ) : (
        <ul className="grid gap-px border bg-border sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {visible.map((p) => {
            const size = measure(engine, p)
            return (
              <li key={p.id} className="group flex flex-col gap-3 bg-background p-4">
                <button
                  type="button"
                  onClick={() => open(p)}
                  className="flex items-start gap-4 text-left"
                  aria-label={`Open ${p.name} in the simulator`}
                >
                  <PatternThumb engine={engine} rle={p.rle} size={88} />
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-xs tracking-wide text-muted-foreground uppercase">
                      {kindOf(p)}
                    </span>
                    <span className="font-medium leading-tight group-hover:underline">
                      {p.name}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {size.population
                        ? `${size.width} × ${size.height} · ${size.population.toLocaleString()} cells`
                        : null}
                      {p.rule !== 'B3/S23' ? ` · ${p.rule}` : ''}
                    </span>
                  </span>
                </button>
                {p.description ? (
                  <p className="line-clamp-3 text-sm text-muted-foreground">{p.description}</p>
                ) : null}
                <div className={cn('mt-auto flex gap-2')}>
                  <Button size="sm" onClick={() => open(p)}>
                    <PlayIcon />
                    Open in simulator
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => copy(p.rle)}>
                    <ClipboardCopyIcon />
                    Copy RLE
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export const Route = createFileRoute('/_authenticated/_app/library/')({
  component: LibraryPage,
})
