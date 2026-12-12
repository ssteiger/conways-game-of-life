import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Skeleton,
  Slider,
  Stat,
  StatTitle,
  StatValue,
  Stats,
  Switch,
  Textarea,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@conways-game-of-life/ui'
import { createFileRoute } from '@tanstack/react-router'
import {
  ClipboardCopyIcon,
  EraserIcon,
  FileInputIcon,
  HandIcon,
  MaximizeIcon,
  PauseIcon,
  PencilIcon,
  PlayIcon,
  ShuffleIcon,
  SkipForwardIcon,
  StepBackIcon,
  StepForwardIcon,
} from 'lucide-react'
import * as React from 'react'
import { toast } from 'sonner'

import { SectionBoundary } from '~/lib/components/PageChrome'
import { takePendingPattern } from '~/lib/life/handoff'
import { GRID_SIZES, RULES, gridSizeOf, readSimulatorSettings } from '~/lib/life/simulatorSettings'

import { type CanvasTool, LifeCanvas, type LifeCanvasHandle } from './-components/LifeCanvas'
import { PatternLibrary } from './-components/PatternLibrary'
import { PopulationChart } from './-components/PopulationChart'
import { BUILTIN_PATTERNS } from './-components/builtinPatterns'
import { describeBehaviour } from './-components/describeBehaviour'
import { LifeSession, SPEED_MAX, SPEED_MIN, loadEngine } from './-components/lifeSession'

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/**
 * Creates the session once the WASM engine has loaded (browser only) and frees it on unmount.
 * It starts from the simulator settings, with the pattern another page or a share link sent,
 * or else the glider gun.
 */
function useLifeSession() {
  const [session, setSession] = React.useState<LifeSession | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let cancelled = false
    let created: LifeSession | null = null
    loadEngine()
      .then((engine) => {
        if (cancelled) return
        const settings = readSimulatorSettings()
        const size = gridSizeOf(settings)
        created = new LifeSession(engine, size.width, size.height)
        created.setWrap(settings.wrap)
        created.setSpeed(settings.speed)
        try {
          created.setRule(settings.rule)
        } catch {
          // A rule saved by an older version: keep Conway's.
        }
        const pending = takePendingPattern()
        if (pending) {
          try {
            created.loadRle(pending.rle, { id: pending.id, name: pending.name })
            if (pending.rule) created.setRule(pending.rule)
          } catch (e) {
            toast.error(`That pattern could not be read: ${errorMessage(e)}`)
          }
        } else if (settings.startWithPattern) {
          const gun = BUILTIN_PATTERNS.find((p) => p.id === 'gosper-glider-gun')
          if (gun) created.loadRle(gun.rle)
        }
        setSession(created)
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(errorMessage(e))
      })
    return () => {
      cancelled = true
      created?.destroy()
    }
  }, [])

  return { session, error }
}

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  return (
    el.isContentEditable ||
    el.tagName === 'INPUT' ||
    el.tagName === 'TEXTAREA' ||
    el.tagName === 'SELECT' ||
    el.getAttribute('role') === 'slider'
  )
}

function IconButton({
  label,
  shortcut,
  children,
  ...props
}: React.ComponentProps<typeof Button> & { label: string; shortcut?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button size="sm" variant="outline" aria-label={label} {...props}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        {label}
        {shortcut ? <span className="ml-2 text-muted-foreground">{shortcut}</span> : null}
      </TooltipContent>
    </Tooltip>
  )
}

function ImportDialog({
  open,
  onOpenChange,
  onLoad,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onLoad: (rle: string) => boolean
}) {
  const [text, setText] = React.useState('')
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Import a pattern</DialogTitle>
          <DialogDescription>
            Paste a pattern in RLE format, for example from LifeWiki or Golly. It replaces what is
            on the grid.
          </DialogDescription>
        </DialogHeader>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={10}
          className="font-mono text-xs"
          placeholder={'#N Glider\nx = 3, y = 3, rule = B3/S23\nbo$2bo$3o!'}
          aria-label="RLE pattern"
        />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={!text.trim()}
            onClick={() => {
              if (onLoad(text)) {
                setText('')
                onOpenChange(false)
              }
            }}
          >
            Load pattern
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Simulator({ session }: { session: LifeSession }) {
  const snap = React.useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot,
  )
  const canvasRef = React.useRef<LifeCanvasHandle>(null)
  const [tool, setTool] = React.useState<CanvasTool>('draw')
  const [importOpen, setImportOpen] = React.useState(false)

  const loadRle = (rle: string): boolean => {
    try {
      session.loadRle(rle)
      return true
    } catch (e) {
      toast.error(`That pattern could not be read: ${errorMessage(e)}`)
      return false
    }
  }

  const copyRle = async () => {
    if (snap.population === 0) {
      toast.info('The grid is empty, so there is nothing to copy.')
      return
    }
    try {
      await navigator.clipboard.writeText(session.toRle())
      toast.success('Pattern copied as RLE')
    } catch (e) {
      toast.error(`Could not copy: ${errorMessage(e)}`)
    }
  }

  // A share link opened while the simulator is already showing.
  React.useEffect(() => {
    const onHash = () => {
      const pending = takePendingPattern()
      if (!pending) return
      try {
        session.loadRle(pending.rle, { id: pending.id, name: pending.name })
        if (pending.rule) session.setRule(pending.rule)
      } catch (e) {
        toast.error(`That pattern could not be read: ${errorMessage(e)}`)
      }
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [session])

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return
      if (document.querySelector('[role="dialog"]')) return
      if (event.key === ' ') {
        event.preventDefault()
        session.toggle()
      } else if (event.key === 'ArrowLeft' || event.key === 'b') {
        event.preventDefault()
        session.stepBack()
      } else if (event.key === 'ArrowRight' || event.key === 'n') {
        event.preventDefault()
        session.pause()
        session.step()
      } else if (event.key === 'f') {
        canvasRef.current?.fit()
      } else if (event.key === 'd') {
        setTool('draw')
      } else if (event.key === 'h') {
        setTool('pan')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [session])

  const sizeId = `${snap.width}x${snap.height}`
  const behaviour = describeBehaviour(snap.behaviour)
  const rewound = snap.generation < snap.frontier
  const knownRule = RULES.find((r) => r.rule === snap.rule)

  return (
    <TooltipProvider delayDuration={300}>
      {/* The play area: toolbar, grid and pattern panel fill the screen below the app header. */}
      <div className="flex shrink-0 flex-col lg:h-[calc(100svh-3rem)]">
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2">
          <IconButton
            label="Step back one generation"
            shortcut="←"
            disabled={snap.generation <= snap.earliest}
            onClick={() => session.stepBack()}
          >
            <StepBackIcon />
          </IconButton>
          <IconButton
            label={snap.running ? 'Pause' : 'Play'}
            shortcut="Space"
            variant={snap.running ? 'default' : 'outline'}
            onClick={() => session.toggle()}
          >
            {snap.running ? <PauseIcon /> : <PlayIcon />}
          </IconButton>
          <IconButton
            label="Step one generation"
            shortcut="→"
            onClick={() => {
              session.pause()
              session.step()
            }}
          >
            <StepForwardIcon />
          </IconButton>
          <div className="flex items-center gap-2 pl-1">
            <Label htmlFor="speed" className="text-xs text-muted-foreground">
              Speed
            </Label>
            <Slider
              id="speed"
              className="w-32"
              min={SPEED_MIN}
              max={SPEED_MAX}
              step={1}
              value={[snap.speed]}
              onValueChange={([v]) => session.setSpeed(v ?? snap.speed)}
              aria-label="Generations per second"
            />
            <span className="w-14 text-xs text-muted-foreground tabular-nums">
              {snap.speed} gen/s
            </span>
          </div>

          <Separator orientation="vertical" className="mx-1 !h-6" />

          <ToggleGroup
            type="single"
            size="sm"
            variant="outline"
            value={tool}
            onValueChange={(v) => v && setTool(v as CanvasTool)}
            aria-label="Tool"
          >
            <ToggleGroupItem value="draw" aria-label="Draw (D)">
              <PencilIcon />
            </ToggleGroupItem>
            <ToggleGroupItem value="pan" aria-label="Pan (H)">
              <HandIcon />
            </ToggleGroupItem>
          </ToggleGroup>
          <IconButton
            label="Fit grid to view"
            shortcut="F"
            onClick={() => canvasRef.current?.fit()}
          >
            <MaximizeIcon />
          </IconButton>
          <IconButton label="Fill randomly" onClick={() => session.randomize(0.25)}>
            <ShuffleIcon />
          </IconButton>
          <IconButton label="Clear grid" onClick={() => session.clear()}>
            <EraserIcon />
          </IconButton>

          <Separator orientation="vertical" className="mx-1 !h-6" />

          <Select
            value={knownRule ? snap.rule : undefined}
            onValueChange={(rule) => {
              try {
                session.setRule(rule)
              } catch (e) {
                toast.error(errorMessage(e))
              }
            }}
          >
            <SelectTrigger size="sm" className="w-44" aria-label="Rule">
              <SelectValue placeholder={snap.rule} />
            </SelectTrigger>
            <SelectContent>
              {RULES.map((r) => (
                <SelectItem key={r.rule} value={r.rule}>
                  {r.name} <span className="font-mono text-xs text-muted-foreground">{r.rule}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={GRID_SIZES.some((s) => s.id === sizeId) ? sizeId : undefined}
            onValueChange={(id) => {
              const size = GRID_SIZES.find((s) => s.id === id)
              if (size) session.resize(size.width, size.height)
            }}
          >
            <SelectTrigger size="sm" className="w-32" aria-label="Grid size">
              <SelectValue placeholder={`${snap.width} × ${snap.height}`} />
            </SelectTrigger>
            <SelectContent>
              {GRID_SIZES.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.width} × {s.height}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex items-center gap-2 pl-1">
            <Switch id="wrap" checked={snap.wrap} onCheckedChange={(v) => session.setWrap(v)} />
            <Label htmlFor="wrap" className="text-xs text-muted-foreground">
              Wrap edges
            </Label>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <div className="relative h-[calc(100svh-7rem)] min-w-0 shrink-0 lg:h-auto lg:flex-1">
            <LifeCanvas
              ref={canvasRef}
              session={session}
              tool={tool}
              className="absolute inset-0 overflow-hidden bg-muted/40"
            />
            <div className="pointer-events-none absolute top-2 left-2 flex flex-wrap items-center gap-x-2 rounded-none border bg-background/90 px-2 py-0.5 text-xs tabular-nums">
              <span>Gen {snap.generation.toLocaleString()}</span>
              <span className="text-muted-foreground">·</span>
              <span>{snap.population.toLocaleString()} cells</span>
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">
                {behaviour.title}
                {snap.behaviour &&
                snap.behaviour.kind !== 'empty' &&
                snap.behaviour.kind !== 'still'
                  ? `, ${behaviour.detail.split(',')[0]}`
                  : ''}
              </span>
            </div>
          </div>

          <aside className="flex max-h-[28rem] shrink-0 flex-col gap-3 border-t p-4 lg:max-h-none lg:w-80 lg:border-t-0 lg:border-l">
            <PatternLibrary
              session={session}
              snap={snap}
              onLoad={(p) => {
                try {
                  session.loadRle(p.rle, { id: p.id, name: p.name })
                } catch (e) {
                  toast.error(`That pattern could not be read: ${errorMessage(e)}`)
                }
              }}
            />
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={() => setImportOpen(true)}
              >
                <FileInputIcon />
                Import RLE
              </Button>
              <Button size="sm" variant="outline" className="flex-1" onClick={copyRle}>
                <ClipboardCopyIcon />
                Copy RLE
              </Button>
            </div>
            <details className="text-xs text-muted-foreground">
              <summary className="cursor-pointer font-medium text-foreground">Controls</summary>
              <ul className="mt-1 space-y-0.5">
                <li>Click or drag to draw; start on a live cell to erase</li>
                <li>Scroll to zoom, shift-drag or right-drag to pan</li>
                <li>Space plays and pauses, → steps forward, ← steps back</li>
                <li>Click the chart or drag the timeline to rewind</li>
                <li>F fits the grid, D draws, H pans</li>
              </ul>
            </details>
          </aside>
        </div>
      </div>

      <Stats>
        <Stat>
          <StatTitle tooltip="Generations since the pattern was loaded, randomised or cleared">
            Generation
          </StatTitle>
          <StatValue>{snap.generation.toLocaleString()}</StatValue>
        </Stat>
        <Stat>
          <StatTitle tooltip="Live cells right now">Population</StatTitle>
          <StatValue>{snap.population.toLocaleString()}</StatValue>
        </Stat>
        <Stat>
          <StatTitle tooltip="Most live cells seen since the pattern was loaded">Peak</StatTitle>
          <StatValue>{snap.peakPopulation.toLocaleString()}</StatValue>
        </Stat>
        <Stat>
          <StatTitle tooltip="Width × height of the box around every live cell">Size</StatTitle>
          <StatValue>
            {snap.bounds ? `${snap.bounds.width} × ${snap.bounds.height}` : '—'}
          </StatValue>
        </Stat>
        <Stat>
          <StatTitle tooltip="Found by spotting repeated states: the same cells again means a still life or oscillator, the same shape somewhere else means a spaceship">
            Behaviour
          </StatTitle>
          <StatValue className="flex-col items-start gap-0">
            <span>{behaviour.title}</span>
            <span className="text-xs font-normal text-muted-foreground">{behaviour.detail}</span>
          </StatValue>
        </Stat>
      </Stats>

      <div className="shrink-0 border-t px-4 pt-3 pb-2">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <h2 className="text-sm font-medium">Population over time</h2>
          <div className="flex min-w-0 flex-1 items-center justify-end gap-3">
            <Label htmlFor="timeline" className="shrink-0 text-xs text-muted-foreground">
              Timeline
            </Label>
            <Slider
              id="timeline"
              className="max-w-md flex-1"
              min={snap.earliest}
              max={Math.max(snap.frontier, snap.earliest + 1)}
              step={1}
              disabled={snap.frontier <= snap.earliest}
              value={[snap.generation]}
              onValueChange={([v]) => {
                session.pause()
                if (v !== undefined) session.seek(v)
              }}
              aria-label="Rewind to generation"
            />
            <span className="w-36 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
              {rewound
                ? `gen ${snap.generation.toLocaleString()} of ${snap.frontier.toLocaleString()}`
                : `${snap.history.length.toLocaleString()} generations`}
            </span>
            <IconButton
              label="Back to the latest generation"
              disabled={!rewound}
              onClick={() => session.seekLatest()}
            >
              <SkipForwardIcon />
            </IconButton>
          </div>
        </div>
        <SectionBoundary name="The population chart">
          <PopulationChart
            history={snap.history}
            current={snap.generation}
            onSeek={(g) => {
              session.pause()
              session.seek(g)
            }}
          />
        </SectionBoundary>
      </div>

      <ImportDialog open={importOpen} onOpenChange={setImportOpen} onLoad={loadRle} />
    </TooltipProvider>
  )
}

const SimulatorPage = () => {
  const { session, error } = useLifeSession()
  return (
    <div className="flex shrink-0 flex-col">
      {error ? (
        <div className="m-4 rounded-xl border border-dashed p-10 text-center">
          <div className="font-medium">The simulation engine did not load</div>
          <div className="mt-1 text-sm text-muted-foreground">{error}</div>
        </div>
      ) : session ? (
        <Simulator session={session} />
      ) : (
        <div className="flex h-[calc(100svh-3rem)] flex-col gap-2 p-4">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="w-full flex-1" />
        </div>
      )}
    </div>
  )
}

export const Route = createFileRoute('/_authenticated/_app/simulator/')({
  component: SimulatorPage,
})
