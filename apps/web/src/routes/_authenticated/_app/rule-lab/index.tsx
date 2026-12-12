import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
  Switch,
} from '@conways-game-of-life/ui'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  DicesIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  RotateCcwIcon,
  StepForwardIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'

import { PageHeader } from '~/lib/components/PageChrome'
import { PatternPicker } from '~/lib/life/PatternPicker'
import { setPendingPattern } from '~/lib/life/handoff'
import { type Engine, useCleanupOnUnmount, useEngine, usePatterns } from '~/lib/life/patterns'
import { RULES } from '~/lib/life/simulatorSettings'
import { normaliseRule, soupRle } from '~/lib/life/soup'

import { LifeCanvas } from '../simulator/-components/LifeCanvas'
import { describeBehaviour } from '../simulator/-components/describeBehaviour'
import { LifeSession, SPEED_MAX, SPEED_MIN } from '../simulator/-components/lifeSession'

const WIDTH = 120
const HEIGHT = 80
const MAX_PANELS = 4
const SOUP = 'soup'
const CUSTOM = 'custom'

interface Panel {
  key: number
  rule: string
}

function RulePanel({
  session,
  panel,
  canRemove,
  onRule,
  onRemove,
  onOpen,
}: {
  session: LifeSession
  panel: Panel
  canRemove: boolean
  onRule: (rule: string) => void
  onRemove: () => void
  onOpen: () => void
}) {
  const snap = React.useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot,
  )
  const known = RULES.find((r) => r.rule === panel.rule)
  const [mode, setMode] = React.useState(known ? panel.rule : CUSTOM)
  const [custom, setCustom] = React.useState(known ? '' : panel.rule)
  const customRule = normaliseRule(custom)
  const behaviour = describeBehaviour(snap.behaviour)

  return (
    <div className="flex min-w-0 flex-col bg-background">
      <div className="flex flex-wrap items-center gap-2 border-b p-2">
        <Select
          value={mode}
          onValueChange={(v) => {
            setMode(v)
            if (v !== CUSTOM) onRule(v)
          }}
        >
          <SelectTrigger size="sm" className="w-44" aria-label="Rule">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RULES.map((r) => (
              <SelectItem key={r.rule} value={r.rule}>
                {r.name} <span className="font-mono text-xs text-muted-foreground">{r.rule}</span>
              </SelectItem>
            ))}
            <SelectItem value={CUSTOM}>Your own rule…</SelectItem>
          </SelectContent>
        </Select>
        {mode === CUSTOM ? (
          <form
            className="flex items-center gap-1"
            onSubmit={(e) => {
              e.preventDefault()
              if (customRule) onRule(customRule)
            }}
          >
            <Input
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="B36/S23"
              className="h-8 w-28 font-mono"
              aria-label="Your own rule in B/S notation"
              aria-invalid={Boolean(custom) && !customRule}
            />
            <Button size="sm" type="submit" variant="outline" disabled={!customRule}>
              Use
            </Button>
          </form>
        ) : null}
        <div className="ml-auto flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={onOpen}>
            Open
          </Button>
          {canRemove ? (
            <Button
              size="icon"
              variant="ghost"
              className="size-8"
              aria-label={`Remove ${panel.rule}`}
              onClick={onRemove}
            >
              <XIcon className="size-4" />
            </Button>
          ) : null}
        </div>
      </div>
      <div className="relative aspect-[3/2] min-h-48">
        <LifeCanvas
          session={session}
          tool="pan"
          className="absolute inset-0 overflow-hidden bg-muted/40"
        />
      </div>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-t p-2 text-xs tabular-nums">
        <span className="font-mono">{snap.rule}</span>
        <span>{snap.population.toLocaleString()} cells</span>
        <span className="text-muted-foreground">peak {snap.peakPopulation.toLocaleString()}</span>
        <span className="ml-auto text-muted-foreground">{behaviour.title}</span>
      </div>
      {known ? <p className="px-2 pb-2 text-xs text-muted-foreground">{known.blurb}</p> : null}
      {mode === CUSTOM && custom && !customRule ? (
        <p className="px-2 pb-2 text-xs text-destructive">
          Write it as B, the neighbour counts that give birth, then /S and the counts that survive.
        </p>
      ) : null}
    </div>
  )
}

function Lab({ engine }: { engine: Engine }) {
  const navigate = useNavigate()
  const { rows } = usePatterns()
  const [panels, setPanels] = React.useState<Panel[]>([
    { key: 0, rule: 'B3/S23' },
    { key: 1, rule: 'B36/S23' },
    { key: 2, rule: 'B3678/S34678' },
    { key: 3, rule: 'B2/S' },
  ])
  const nextKey = React.useRef(4)
  const [seedSource, setSeedSource] = React.useState(SOUP)
  const [seed, setSeed] = React.useState(() => Math.floor(Math.random() * 1e9))
  const [density, setDensity] = React.useState(0.35)
  const [wrap, setWrap] = React.useState(true)
  const [running, setRunning] = React.useState(false)
  const [speed, setSpeed] = React.useState(15)
  const [generation, setGeneration] = React.useState(0)

  const sessions = React.useRef(new Map<number, LifeSession>())
  const seedRle = React.useMemo(() => {
    if (seedSource === SOUP) return soupRle(40, density, seed)
    return rows.find((p) => p.id === seedSource)?.rle ?? soupRle(40, density, seed)
  }, [seedSource, density, seed, rows])

  const sessionFor = (panel: Panel): LifeSession => {
    let s = sessions.current.get(panel.key)
    if (!s) {
      s = new LifeSession(engine, WIDTH, HEIGHT)
      sessions.current.set(panel.key, s)
      s.loadRle(seedRle)
      s.setRule(panel.rule)
      s.setWrap(wrap)
    }
    return s
  }

  const resetAll = React.useCallback(() => {
    for (const p of panels) {
      const s = sessions.current.get(p.key)
      if (!s) continue
      s.loadRle(seedRle)
      s.setRule(p.rule)
      s.setWrap(wrap)
    }
    setGeneration(0)
  }, [panels, seedRle, wrap])

  // A new seed, wrap setting or rule restarts every panel from the same start.
  React.useEffect(() => {
    resetAll()
  }, [resetAll])

  // Free the sessions of removed panels, and all of them on leaving.
  React.useEffect(() => {
    const keys = new Set(panels.map((p) => p.key))
    for (const [key, s] of sessions.current) {
      if (!keys.has(key)) {
        s.destroy()
        sessions.current.delete(key)
      }
    }
  }, [panels])
  useCleanupOnUnmount(() => {
    for (const s of sessions.current.values()) s.destroy()
    sessions.current.clear()
  })

  const stepAll = React.useCallback((n: number) => {
    let g = 0
    for (const s of sessions.current.values()) {
      s.step(n)
      g = s.universe.generation
    }
    setGeneration(g)
  }, [])

  // One clock for every panel, so they stay on the same generation.
  React.useEffect(() => {
    if (!running) return
    let frame = 0
    let last = performance.now()
    let backlog = 0
    const loop = (now: number) => {
      backlog += ((now - last) / 1000) * speed
      last = now
      const ticks = Math.min(Math.floor(backlog), 10)
      backlog = ticks === 10 ? 0 : backlog - ticks
      if (ticks > 0) stepAll(ticks)
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [running, speed, stepAll])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-4 border p-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="lab-seed">Start from</Label>
          <PatternPicker
            id="lab-seed"
            rows={rows}
            value={seedSource}
            onChange={setSeedSource}
            extra={[{ value: SOUP, label: 'Random soup' }]}
            className="w-56"
          />
        </div>
        {seedSource === SOUP ? (
          <>
            <div className="flex flex-col gap-2">
              <Label htmlFor="lab-density">Density {Math.round(density * 100)}%</Label>
              <Slider
                id="lab-density"
                className="h-9 w-36"
                min={5}
                max={80}
                step={5}
                value={[Math.round(density * 100)]}
                onValueChange={([v]) => setDensity((v ?? 35) / 100)}
              />
            </div>
            <Button variant="outline" onClick={() => setSeed(Math.floor(Math.random() * 1e9))}>
              <DicesIcon />
              New soup
            </Button>
          </>
        ) : null}
        <div className="flex items-center gap-2 pb-2">
          <Switch id="lab-wrap" checked={wrap} onCheckedChange={setWrap} />
          <Label htmlFor="lab-wrap">Wrap edges</Label>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => setRunning((r) => !r)} variant={running ? 'default' : 'outline'}>
          {running ? <PauseIcon /> : <PlayIcon />}
          {running ? 'Pause' : 'Play'}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setRunning(false)
            stepAll(1)
          }}
        >
          <StepForwardIcon />
          Step
        </Button>
        <Button variant="outline" onClick={resetAll}>
          <RotateCcwIcon />
          Restart
        </Button>
        <div className="flex items-center gap-2 pl-2">
          <Label htmlFor="lab-speed" className="text-xs text-muted-foreground">
            Speed
          </Label>
          <Slider
            id="lab-speed"
            className="w-32"
            min={SPEED_MIN}
            max={Math.min(SPEED_MAX, 60)}
            step={1}
            value={[speed]}
            onValueChange={([v]) => setSpeed(v ?? speed)}
          />
          <span className="w-14 text-xs text-muted-foreground tabular-nums">{speed} gen/s</span>
        </div>
        <span className="ml-auto text-sm tabular-nums">Gen {generation.toLocaleString()}</span>
        {panels.length < MAX_PANELS ? (
          <Button
            variant="outline"
            onClick={() => setPanels((p) => [...p, { key: nextKey.current++, rule: 'B3/S23' }])}
          >
            <PlusIcon />
            Add a rule
          </Button>
        ) : null}
      </div>

      <div className="grid gap-px border bg-border md:grid-cols-2">
        {panels.map((panel) => (
          <RulePanel
            key={panel.key}
            session={sessionFor(panel)}
            panel={panel}
            canRemove={panels.length > 1}
            onRule={(rule) =>
              setPanels((all) => all.map((p) => (p.key === panel.key ? { ...p, rule } : p)))
            }
            onRemove={() => setPanels((all) => all.filter((p) => p.key !== panel.key))}
            onOpen={() => {
              setPendingPattern({ rle: seedRle, rule: panel.rule, name: `Seed for ${panel.rule}` })
              void navigate({ to: '/simulator' })
            }}
          />
        ))}
      </div>
    </div>
  )
}

function RuleLabPage() {
  const { engine, error } = useEngine()
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <PageHeader
        title="Rule lab"
        description="One starting pattern, several rules, side by side. A rule says how many live neighbours bring a cell to life (B) and how many keep it alive (S)."
      />
      {error ? (
        <p className="text-sm text-muted-foreground">The simulation engine did not load: {error}</p>
      ) : engine ? (
        <Lab engine={engine} />
      ) : null}
    </div>
  )
}

export const Route = createFileRoute('/_authenticated/_app/rule-lab/')({
  component: RuleLabPage,
})
