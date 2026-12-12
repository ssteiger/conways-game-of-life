import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  Progress,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Stat,
  StatTitle,
  StatValue,
  Stats,
  Switch,
  Textarea,
} from '@conways-game-of-life/ui'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { ActivityIcon, PlayIcon, SquareIcon } from 'lucide-react'
import * as React from 'react'
import { toast } from 'sonner'

import { EmptyState, PageHeader, SectionBoundary } from '~/lib/components/PageChrome'
import { PatternPicker } from '~/lib/life/PatternPicker'
import { type AnalysisResult, MAX_ANALYSIS_GENERATIONS, analysePattern } from '~/lib/life/analyse'
import { setPendingPattern } from '~/lib/life/handoff'
import { PatternThumb, errorMessage, useEngine, usePatterns } from '~/lib/life/patterns'
import { RULES } from '~/lib/life/simulatorSettings'

import { PopulationChart } from '../simulator/-components/PopulationChart'
import { describeBehaviour, speedLabel } from '../simulator/-components/describeBehaviour'

const PASTE = 'paste'
const OWN_RULE = 'own'
const GENERATIONS = [500, 1000, 2000, MAX_ANALYSIS_GENERATIONS]
const ARENAS = [
  { id: '200', size: 200, label: '200 × 200' },
  { id: '400', size: 400, label: '400 × 400' },
  { id: '800', size: 800, label: '800 × 800' },
]

function Verdict({ result }: { result: AnalysisResult }) {
  const b = result.behaviour
  const { title, detail } = describeBehaviour(b)
  let summary: string
  if (!b) {
    summary = `After ${result.generations.toLocaleString()} generations it is still changing, with no repeat found. It may settle later, or grow for ever.`
  } else if (b.kind === 'empty') {
    summary = `Every cell was dead by generation ${b.since.toLocaleString()}.`
  } else if (b.kind === 'still') {
    summary =
      b.since === 0
        ? 'It is a still life: nothing changes from one generation to the next.'
        : `It settled into a still life at generation ${b.since.toLocaleString()}.`
  } else if (b.kind === 'oscillator') {
    summary =
      b.since === 0
        ? `It is an oscillator that repeats every ${b.period} generations.`
        : `From generation ${b.since.toLocaleString()} it repeats every ${b.period} generations.`
  } else {
    const cells = Math.max(Math.abs(b.dx), Math.abs(b.dy))
    summary = `It is a spaceship${b.since ? ` from generation ${b.since.toLocaleString()}` : ''}: every ${b.period} generations the same shape reappears ${cells} cell${cells === 1 ? '' : 's'} away, a speed of ${speedLabel(cells, b.period)}.`
  }
  return (
    <div className="flex flex-col gap-1">
      <div className="text-3xl font-medium tracking-tight">{title}</div>
      <div className="text-sm text-muted-foreground">{detail}</div>
      <p className="mt-2 max-w-2xl">{summary}</p>
      {result.touchedEdge ? (
        <p className="max-w-2xl text-sm text-muted-foreground">
          Cells reached the edge of the arena, where they die. On a bigger arena, or with wrapping
          edges, the result may differ.
        </p>
      ) : null}
    </div>
  )
}

function AnalysisPage() {
  const navigate = useNavigate()
  const { engine, error: engineError } = useEngine()
  const { rows } = usePatterns()
  const [source, setSource] = React.useState<string | undefined>(undefined)
  const [pasted, setPasted] = React.useState('')
  const [generations, setGenerations] = React.useState(1000)
  const [arena, setArena] = React.useState('400')
  const [wrap, setWrap] = React.useState(false)
  const [rule, setRule] = React.useState(OWN_RULE)
  const [progress, setProgress] = React.useState<number | null>(null)
  const [result, setResult] = React.useState<{
    name: string
    rle: string
    data: AnalysisResult
  } | null>(null)
  const abortRef = React.useRef<AbortController | null>(null)

  React.useEffect(() => () => abortRef.current?.abort(), [])

  const defaultPattern = rows.find((p) => p.slug === 'r-pentomino') ?? rows[0]
  const chosen = source ?? defaultPattern?.id
  const pattern = rows.find((p) => p.id === chosen)
  const rle = chosen === PASTE ? pasted : pattern?.rle
  const name = chosen === PASTE ? 'Pasted pattern' : (pattern?.name ?? '')

  const run = async () => {
    if (!engine || !rle?.trim()) return
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setProgress(0)
    const size = ARENAS.find((a) => a.id === arena)?.size ?? 400
    try {
      const data = await analysePattern(engine, rle, {
        generations,
        width: size,
        height: size,
        wrap,
        rule: rule === OWN_RULE ? undefined : rule,
        stopWhenSettledFor: 200,
        onProgress: (g) => setProgress(g),
        signal: controller.signal,
      })
      setResult({ name, rle, data })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast.error(errorMessage(e))
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
        setProgress(null)
      }
    }
  }

  const data = result?.data
  const growth = data?.initialPopulation ? data.finalPopulation / data.initialPopulation : null

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <PageHeader
        title="Analysis"
        description="Run a pattern off screen and find out what it becomes: how its population moves, and whether it settles into a still life, an oscillator or a spaceship."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">What to analyse</CardTitle>
          <CardDescription>
            The run stops early once the pattern has held still, repeated or moved the same way for
            200 generations.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="analysis-pattern">Pattern</Label>
              <PatternPicker
                id="analysis-pattern"
                rows={rows}
                value={chosen}
                onChange={setSource}
                extra={[{ value: PASTE, label: 'Paste RLE…' }]}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="analysis-rule">Rule</Label>
              <Select value={rule} onValueChange={setRule}>
                <SelectTrigger id="analysis-rule" className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={OWN_RULE}>The pattern's own</SelectItem>
                  {RULES.map((r) => (
                    <SelectItem key={r.rule} value={r.rule}>
                      {r.name}{' '}
                      <span className="font-mono text-xs text-muted-foreground">{r.rule}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="analysis-generations">Up to</Label>
              <Select value={String(generations)} onValueChange={(v) => setGenerations(Number(v))}>
                <SelectTrigger id="analysis-generations" className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GENERATIONS.map((g) => (
                    <SelectItem key={g} value={String(g)}>
                      {g.toLocaleString()} generations
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="analysis-arena">Arena</Label>
              <Select value={arena} onValueChange={setArena}>
                <SelectTrigger id="analysis-arena" className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ARENAS.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2 pb-2">
              <Switch id="analysis-wrap" checked={wrap} onCheckedChange={setWrap} />
              <Label htmlFor="analysis-wrap">Wrap edges</Label>
            </div>
          </div>

          {chosen === PASTE ? (
            <Textarea
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              rows={6}
              className="font-mono text-xs"
              placeholder={'x = 3, y = 3, rule = B3/S23\nbo$2bo$3o!'}
              aria-label="RLE pattern"
            />
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            {progress === null ? (
              <Button disabled={!engine || !rle?.trim()} onClick={run}>
                <ActivityIcon />
                Analyse
              </Button>
            ) : (
              <Button variant="outline" onClick={() => abortRef.current?.abort()}>
                <SquareIcon />
                Stop
              </Button>
            )}
            {progress !== null ? (
              <div className="flex min-w-48 flex-1 items-center gap-3">
                <Progress value={(progress / generations) * 100} className="max-w-sm" />
                <span className="text-xs text-muted-foreground tabular-nums">
                  gen {progress.toLocaleString()}
                </span>
              </div>
            ) : null}
            {engineError ? (
              <span className="text-sm text-muted-foreground">
                The engine did not load: {engineError}
              </span>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {result && data ? (
        <section className="flex flex-col gap-0 border">
          <div className="flex flex-col gap-6 p-4 sm:flex-row sm:items-start lg:p-6">
            <PatternThumb engine={engine} rle={result.rle} size={120} />
            <div className="min-w-0 flex-1">
              <div className="mb-2 text-xs tracking-wide text-muted-foreground uppercase">
                {result.name} · {data.rule}
              </div>
              <Verdict result={data} />
            </div>
            <Button
              variant="outline"
              onClick={() => {
                setPendingPattern({
                  rle: result.rle,
                  name: result.name,
                  rule: rule === OWN_RULE ? undefined : rule,
                })
                void navigate({ to: '/simulator' })
              }}
            >
              <PlayIcon />
              Open in simulator
            </Button>
          </div>
          <Stats>
            <Stat>
              <StatTitle tooltip="Live cells at the start">Start</StatTitle>
              <StatValue>{data.initialPopulation.toLocaleString()}</StatValue>
            </Stat>
            <Stat>
              <StatTitle tooltip="Live cells when the run ended">End</StatTitle>
              <StatValue>{data.finalPopulation.toLocaleString()}</StatValue>
            </Stat>
            <Stat>
              <StatTitle tooltip="Most live cells at once, and when">Peak</StatTitle>
              <StatValue className="flex-col items-start gap-0">
                <span>{data.peak.population.toLocaleString()}</span>
                <span className="text-xs font-normal text-muted-foreground">
                  at gen {data.peak.generation.toLocaleString()}
                </span>
              </StatValue>
            </Stat>
            <Stat>
              <StatTitle tooltip="End population divided by start population">Growth</StatTitle>
              <StatValue>
                {growth === null ? '—' : `${growth.toFixed(growth < 10 ? 2 : 0)}×`}
              </StatValue>
            </Stat>
            <Stat>
              <StatTitle tooltip="Box around every live cell at the end">Final size</StatTitle>
              <StatValue>
                {data.endBounds ? `${data.endBounds.width} × ${data.endBounds.height}` : '—'}
              </StatValue>
            </Stat>
            <Stat>
              <StatTitle tooltip="Generations computed before the run ended">Ran for</StatTitle>
              <StatValue className="flex-col items-start gap-0">
                <span>{data.generations.toLocaleString()}</span>
                <span className="text-xs font-normal text-muted-foreground">
                  {data.stoppedEarly ? 'stopped once settled' : 'the full run'}
                </span>
              </StatValue>
            </Stat>
          </Stats>
          <div className="border-t px-4 pt-3 pb-2">
            <h2 className="mb-1 text-sm font-medium">Population over time</h2>
            <SectionBoundary name="The population chart">
              <PopulationChart history={data.history} />
            </SectionBoundary>
          </div>
        </section>
      ) : progress === null ? (
        <EmptyState title="No analysis yet">
          Pick a pattern and press Analyse. The R-pentomino is a good start: five cells that take
          over a thousand generations to settle.
        </EmptyState>
      ) : null}
    </div>
  )
}

export const Route = createFileRoute('/_authenticated/_app/analysis/')({
  component: AnalysisPage,
})
