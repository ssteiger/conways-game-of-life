import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  Progress,
  cn,
} from '@conways-game-of-life/ui'
import { createFileRoute } from '@tanstack/react-router'
import {
  CheckIcon,
  CircleIcon,
  EraserIcon,
  LightbulbIcon,
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
  TrophyIcon,
} from 'lucide-react'
import * as React from 'react'
import { toast } from 'sonner'

import { PageHeader } from '~/lib/components/PageChrome'
import { analysePattern } from '~/lib/life/analyse'
import { type Engine, errorMessage, useCleanupOnUnmount, useEngine } from '~/lib/life/patterns'

import { LifeCanvas } from '../simulator/-components/LifeCanvas'
import { LifeSession } from '../simulator/-components/lifeSession'
import {
  CHALLENGES,
  type Challenge,
  recordSolution,
  resetProgress,
  useChallengeProgress,
} from './-challenges'

const EDITOR_W = 48
const EDITOR_H = 32
const ARENA = 300

type Outcome = { ok: true } | { ok: false; reason: string }

function Workbench({ engine, challenge }: { engine: Engine; challenge: Challenge }) {
  const [session] = React.useState(() => {
    const s = new LifeSession(engine, EDITOR_W, EDITOR_H)
    s.setWrap(false)
    return s
  })
  useCleanupOnUnmount(() => session.destroy())
  const snap = React.useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot,
  )
  const progress = useChallengeProgress()
  const solved = progress[challenge.id]
  const [drawn, setDrawn] = React.useState<string | null>(null)
  const [checking, setChecking] = React.useState(false)
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const [showHint, setShowHint] = React.useState(false)

  // A new challenge starts with a clean grid.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs again for each challenge on purpose
  React.useEffect(() => {
    session.pause()
    session.clear()
    setDrawn(null)
    setOutcome(null)
    setShowHint(false)
  }, [session, challenge.id])

  // Any edit makes the last verdict stale.
  const version = snap.generation === 0 ? snap.population : null
  React.useEffect(() => {
    if (version !== null) setOutcome(null)
  }, [version])

  const editing = snap.generation === 0
  const overLimit = challenge.maxCells !== undefined && snap.population > challenge.maxCells

  const restore = () => {
    session.pause()
    if (drawn) session.loadRle(drawn)
  }

  const check = async () => {
    if (!editing) restore()
    if (session.universe.population === 0) {
      setOutcome({ ok: false, reason: 'Draw something first.' })
      return
    }
    if (challenge.maxCells !== undefined && session.universe.population > challenge.maxCells) {
      setOutcome({ ok: false, reason: `Use at most ${challenge.maxCells} cells.` })
      return
    }
    const rle = session.toRle()
    setChecking(true)
    try {
      const result = await analysePattern(engine, rle, {
        generations: challenge.generations,
        width: ARENA,
        height: ARENA,
        wrap: false,
        rule: 'B3/S23',
        stopWhenSettledFor: 30,
      })
      const reason = challenge.check(result)
      if (reason) setOutcome({ ok: false, reason })
      else {
        setOutcome({ ok: true })
        recordSolution(challenge.id, result.initialPopulation, rle)
        toast.success(`${challenge.title}: solved`)
      }
    } catch (e) {
      setOutcome({ ok: false, reason: errorMessage(e) })
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2 text-xs tracking-wide text-muted-foreground uppercase">
          {challenge.level}
          {solved ? (
            <span className="flex items-center gap-1 text-foreground">
              <CheckIcon className="size-3" /> Solved with {solved.cells} cells
            </span>
          ) : null}
        </div>
        <h2 className="text-2xl font-medium tracking-tight">{challenge.title}</h2>
        <p className="max-w-2xl">{challenge.goal}</p>
        {showHint ? (
          <p className="max-w-2xl text-sm text-muted-foreground">{challenge.hint}</p>
        ) : (
          <Button
            variant="link"
            size="sm"
            className="self-start px-0"
            onClick={() => setShowHint(true)}
          >
            <LightbulbIcon />
            Show a hint
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={snap.running ? 'default' : 'outline'}
          size="sm"
          onClick={() => {
            if (editing && !snap.running) setDrawn(session.toRle())
            session.toggle()
          }}
          disabled={snap.population === 0 && editing}
        >
          {snap.running ? <PauseIcon /> : <PlayIcon />}
          {snap.running ? 'Pause' : 'Try it'}
        </Button>
        <Button size="sm" variant="outline" onClick={restore} disabled={editing || !drawn}>
          <RotateCcwIcon />
          Back to my drawing
        </Button>
        <Button size="sm" variant="outline" onClick={() => session.clear()}>
          <EraserIcon />
          Clear
        </Button>
        <span
          className={cn(
            'text-sm tabular-nums',
            overLimit ? 'text-destructive' : 'text-muted-foreground',
          )}
        >
          {snap.population} cells
          {challenge.maxCells !== undefined ? ` of ${challenge.maxCells} allowed` : ''}
          {editing ? '' : ` · gen ${snap.generation}`}
        </span>
        <Button className="ml-auto" onClick={check} disabled={checking}>
          {checking ? 'Checking…' : 'Check my answer'}
        </Button>
      </div>

      <div className="relative h-[min(60svh,32rem)] border">
        <LifeCanvas
          session={session}
          tool="draw"
          className="absolute inset-0 overflow-hidden bg-muted/40"
        />
        {!editing ? (
          <div className="pointer-events-none absolute top-2 left-2 border bg-background/90 px-2 py-0.5 text-xs">
            Running. Drawing now changes the running grid, not your answer.
          </div>
        ) : null}
      </div>

      {outcome ? (
        <div
          aria-live="polite"
          className={cn(
            'flex items-start gap-3 border p-4',
            outcome.ok ? 'bg-foreground text-background' : 'bg-muted/40',
          )}
        >
          {outcome.ok ? (
            <TrophyIcon className="mt-0.5 size-5" />
          ) : (
            <CircleIcon className="mt-0.5 size-5" />
          )}
          <div>
            <div className="font-medium">{outcome.ok ? 'Solved' : 'Not yet'}</div>
            <div className={cn('text-sm', !outcome.ok && 'text-muted-foreground')}>
              {outcome.ok
                ? 'Nicely done. Try it again with fewer cells, or move on to the next one.'
                : outcome.reason}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function ChallengesPage() {
  const { engine, error } = useEngine()
  const progress = useChallengeProgress()
  const [selected, setSelected] = React.useState(CHALLENGES[0]?.id ?? '')
  const challenge = CHALLENGES.find((c) => c.id === selected) ?? CHALLENGES[0]
  const solvedCount = CHALLENGES.filter((c) => progress[c.id]).length

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <PageHeader
        title="Challenges"
        description="Puzzles to learn how Life behaves. Draw an answer, try it, then check it."
        actions={
          solvedCount ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="outline">
                  Reset progress
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset every challenge?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Your {solvedCount} solved challenges and their answers are forgotten in this
                    browser.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={resetProgress}>Reset</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null
        }
      />

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="flex flex-col gap-3 lg:sticky lg:top-4 lg:w-72 lg:shrink-0">
          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-sm">
              <span>Progress</span>
              <span className="text-muted-foreground tabular-nums">
                {solvedCount} of {CHALLENGES.length}
              </span>
            </div>
            <Progress value={(solvedCount / CHALLENGES.length) * 100} />
          </div>
          <nav aria-label="Challenges" className="flex flex-col border">
            {CHALLENGES.map((c, i) => {
              const done = progress[c.id]
              const active = c.id === challenge?.id
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelected(c.id)}
                  aria-current={active ? 'true' : undefined}
                  className={cn(
                    'flex items-center gap-3 border-b px-3 py-2.5 text-left text-sm last:border-b-0 hover:bg-muted/50',
                    active && 'bg-muted',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-6 shrink-0 items-center justify-center border text-xs tabular-nums',
                      done && 'bg-foreground text-background',
                    )}
                  >
                    {done ? <CheckIcon className="size-3.5" /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{c.title}</span>
                    <span className="block text-xs text-muted-foreground">
                      {c.level}
                      {done ? ` · ${done.cells} cells` : ''}
                    </span>
                  </span>
                </button>
              )
            })}
          </nav>
        </aside>

        {error ? (
          <p className="text-sm text-muted-foreground">
            The simulation engine did not load: {error}
          </p>
        ) : engine && challenge ? (
          <Workbench engine={engine} challenge={challenge} />
        ) : null}
      </div>
    </div>
  )
}

export const Route = createFileRoute('/_authenticated/_app/challenges/')({
  component: ChallengesPage,
})
