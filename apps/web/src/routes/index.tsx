import { Link, createFileRoute } from '@tanstack/react-router'
import { Button, ThemeToggle, cn } from '@conways-game-of-life/ui'
import {
  Activity,
  ArrowRight,
  BookOpen,
  ClipboardCopy,
  Cpu,
  History,
  LineChart,
  MousePointer2,
  Radar,
  Save,
  SlidersHorizontal,
} from 'lucide-react'
import type * as React from 'react'

import { LiveGrid } from './-landing/LiveGrid'
import { NeighbourhoodPlayground } from './-landing/NeighbourhoodPlayground'
import { PopulationDemo } from './-landing/PopulationDemo'
import { BUILTIN_PATTERNS } from './_authenticated/_app/simulator/-components/builtinPatterns'
import { AuthLogo } from './auth/-components/AuthLogo'

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: "Game of Life: explore, analyse and save Conway's patterns" },
      {
        name: 'description',
        content:
          'Draw or load a Game of Life pattern, run it, rewind it and see what it does: still life, oscillator period, spaceship speed. A Rust and WebAssembly engine that runs in your browser.',
      },
    ],
  }),
  loader: ({ context }) => ({ signedIn: Boolean(context.user) }),
  component: LandingPage,
})

const DARK = 'oklch(0.16 0.02 270)'

function rleOf(id: string): string {
  const pattern = BUILTIN_PATTERNS.find((p) => p.id === id)
  if (!pattern) throw new Error(`Unknown built-in pattern ${id}`)
  return pattern.rle
}

const NAV = [
  { href: '#rules', label: 'The rules' },
  { href: '#patterns', label: 'Patterns' },
  { href: '#features', label: 'Features' },
  { href: '#engine', label: 'Engine' },
  { href: '#faq', label: 'FAQ' },
]

function LandingPage() {
  const { signedIn } = Route.useLoaderData()

  return (
    <div className="bg-background text-foreground min-h-screen">
      <Header signedIn={signedIn} />
      <main>
        <Hero signedIn={signedIn} />
        <RulesSection />
        <PatternsSection />
        <AnalysisSection />
        <FeaturesSection />
        <RuleVariantsSection />
        <EngineSection />
        <StepsSection />
        <FaqSection />
        <FinalCta signedIn={signedIn} />
      </main>
      <Footer />
    </div>
  )
}

/* ------------------------------------------------------------------------ */

function PrimaryCta({ signedIn, className }: { signedIn: boolean; className?: string }) {
  return (
    <Button asChild size="lg" className={cn('bg-brand hover:bg-brand/90 text-white', className)}>
      {signedIn ? (
        <Link to="/simulator">
          Open the simulator <ArrowRight />
        </Link>
      ) : (
        <Link to="/auth/register">
          Start exploring, it&rsquo;s free <ArrowRight />
        </Link>
      )}
    </Button>
  )
}

function Header({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="bg-background/80 sticky top-0 z-30 border-b backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-6">
        <AuthLogo />
        <nav aria-label="Sections" className="hidden items-center gap-5 md:flex">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-muted-foreground hover:text-foreground text-sm transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {signedIn ? (
            <Button asChild>
              <Link to="/simulator">Open app</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" className="hidden sm:inline-flex">
                <Link to="/auth/login">Sign in</Link>
              </Button>
              <Button asChild>
                <Link to="/auth/register">Get started</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

function Hero({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="relative isolate overflow-hidden text-white" style={{ background: DARK }}>
      <LiveGrid
        trail
        reseedOnSettle
        resetAfter={1500}
        cell={10}
        speed={12}
        className="absolute inset-0 -z-10"
        label="A random Game of Life soup evolving in the background"
      />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[oklch(0.16_0.02_270)] via-[oklch(0.16_0.02_270/0.85)] to-[oklch(0.16_0.02_270/0.3)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-t from-[oklch(0.16_0.02_270)] to-transparent" />

      <div className="mx-auto max-w-6xl px-6 pt-24 pb-28 sm:pt-32 sm:pb-36">
        <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-sm text-white/80">
          <span className="size-2 rounded-full bg-[oklch(0.72_0.17_279)]" />
          Conway&rsquo;s Game of Life, in your browser
        </p>
        <h1 className="max-w-3xl text-4xl font-semibold text-balance sm:text-6xl">
          Draw a pattern. Watch it evolve. Find out what it does.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-pretty text-white/75">
          Game of Life is a simulator and pattern notebook for Conway&rsquo;s cellular automaton.
          Run any pattern forwards and backwards, and the app tells you when it has become a still
          life, an oscillator with a given period, or a spaceship with a given speed.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <PrimaryCta signedIn={signedIn} />
          <Button
            asChild
            size="lg"
            variant="outline"
            className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white"
          >
            <a href="#rules">How the Game of Life works</a>
          </Button>
        </div>

        <dl className="mt-16 grid max-w-3xl grid-cols-2 gap-6 sm:grid-cols-4">
          {[
            ['Rust + WebAssembly', 'engine, runs locally'],
            ['120 gen/s', 'top playback speed'],
            ['15 classics', 'in the pattern library'],
            ['RLE', 'in and out, like Golly'],
          ].map(([value, label]) => (
            <div key={value}>
              <dt className="sr-only">{label}</dt>
              <dd className="text-base font-semibold">{value}</dd>
              <dd className="text-sm text-white/60">{label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------------ */

function Section({
  id,
  eyebrow,
  title,
  intro,
  children,
  className,
}: {
  id?: string
  eyebrow: string
  title: string
  intro?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section id={id} className={cn('scroll-mt-14 py-24', className)}>
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-12 max-w-2xl">
          <p className="text-brand mb-3 text-sm font-semibold">{eyebrow}</p>
          <h2 className="text-3xl font-semibold text-balance sm:text-4xl">{title}</h2>
          {intro && <div className="text-muted-foreground mt-4 text-lg text-pretty">{intro}</div>}
        </div>
        {children}
      </div>
    </section>
  )
}

/** A static before/after picture of one rule on a 3×3 neighbourhood. */
function RuleDiagram({ before, after }: { before: string; after: boolean }) {
  const cells = before.split('').map((c) => c === '1')
  return (
    <div className="flex items-center gap-3" aria-hidden>
      <div className="grid grid-cols-3 gap-0.5">
        {cells.map((alive, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed 3×3 picture
            key={i}
            className={cn(
              'size-4 rounded-[3px]',
              alive ? 'bg-brand' : 'bg-muted',
              i === 4 && 'ring-foreground/40 ring-1',
            )}
          />
        ))}
      </div>
      <span className="text-muted-foreground">→</span>
      <div
        className={cn(
          'size-4 rounded-[3px] ring-1 ring-foreground/40',
          after ? 'bg-brand' : 'bg-muted',
        )}
      />
    </div>
  )
}

const RULES = [
  {
    name: 'Underpopulation',
    text: 'A live cell with fewer than two live neighbours dies, as if from loneliness.',
    before: '000010100',
    after: false,
  },
  {
    name: 'Survival',
    text: 'A live cell with two or three live neighbours lives on to the next generation.',
    before: '100010001',
    after: true,
  },
  {
    name: 'Overpopulation',
    text: 'A live cell with more than three live neighbours dies, as if from crowding.',
    before: '101010101',
    after: false,
  },
  {
    name: 'Birth',
    text: 'An empty cell with exactly three live neighbours becomes alive.',
    before: '101000010',
    after: true,
  },
]

function RulesSection() {
  return (
    <Section
      id="rules"
      eyebrow="The rules"
      title="Four rules, applied to every cell at once"
      intro={
        <>
          <p>
            The Game of Life is a grid of cells that are either alive or empty. Each generation,
            every cell looks at its eight neighbours and the same four rules decide whether it is
            alive in the next one. Nobody plays it: you set up the first generation, and the rules
            do the rest.
          </p>
          <p className="mt-4">
            John Conway invented it in 1970. Out of these rules come patterns that sit still, blink,
            travel across the grid, and even build other patterns.
          </p>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {RULES.map((rule) => (
          <div key={rule.name} className="bg-card rounded-xl border p-5">
            <RuleDiagram before={rule.before} after={rule.after} />
            <h3 className="mt-5 font-semibold">{rule.name}</h3>
            <p className="text-muted-foreground mt-1.5 text-sm">{rule.text}</p>
          </div>
        ))}
      </div>
      <div className="mt-8">
        <NeighbourhoodPlayground />
      </div>
      <p className="text-muted-foreground mt-6 text-sm">
        In the usual shorthand this rule set is written <code className="font-mono">B3/S23</code>:
        born with 3 neighbours, survives with 2 or 3.
      </p>
    </Section>
  )
}

/* ------------------------------------------------------------------------ */

const SHOWCASE = [
  {
    id: 'glider',
    kind: 'Spaceship',
    fact: 'Moves one cell diagonally every 4 generations, a speed written c/4.',
    cols: 32,
    rows: 20,
    speed: 8,
  },
  {
    id: 'lwss',
    kind: 'Spaceship',
    fact: 'Travels sideways two cells every 4 generations, at c/2.',
    cols: 32,
    rows: 20,
    speed: 8,
  },
  {
    id: 'pulsar',
    kind: 'Oscillator',
    fact: 'Returns to its starting shape every 3 generations.',
    cols: 27,
    rows: 17,
    speed: 4,
  },
  {
    id: 'pentadecathlon',
    kind: 'Oscillator',
    fact: 'Cycles through 15 shapes before repeating.',
    cols: 32,
    rows: 20,
    speed: 6,
    wrap: false,
  },
  {
    id: 'gosper-glider-gun',
    kind: 'Gun',
    fact: 'Fires a new glider every 30 generations, forever.',
    cols: 48,
    rows: 30,
    speed: 15,
    wrap: false,
    resetAfter: 400,
  },
  {
    id: 'diehard',
    kind: 'Methuselah',
    fact: 'Seven cells that churn for 130 generations, then vanish completely.',
    cols: 40,
    rows: 25,
    speed: 10,
    resetAfter: 160,
  },
] as const

function PatternsSection() {
  return (
    <Section
      id="patterns"
      eyebrow="Patterns"
      title="Simple rules, surprisingly rich behaviour"
      intro="Decades of Life enthusiasts have named and catalogued thousands of patterns. These six are running live on the same engine the simulator uses, and all of them are in the built-in library."
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {SHOWCASE.map((item) => {
          const pattern = BUILTIN_PATTERNS.find((p) => p.id === item.id)
          if (!pattern) return null
          return (
            <figure key={item.id} className="bg-card overflow-hidden rounded-xl border">
              <LiveGrid
                rle={pattern.rle}
                cols={item.cols}
                rows={item.rows}
                speed={item.speed}
                wrap={'wrap' in item ? item.wrap : true}
                resetAfter={'resetAfter' in item ? item.resetAfter : undefined}
                background={DARK}
                className="aspect-[8/5] w-full"
                label={`${pattern.name}, running`}
              />
              <figcaption className="p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-semibold">{pattern.name}</h3>
                  <span className="text-muted-foreground text-sm">{item.kind}</span>
                </div>
                <p className="text-muted-foreground mt-1.5 text-sm">{item.fact}</p>
              </figcaption>
            </figure>
          )
        })}
      </div>
    </Section>
  )
}

/* ------------------------------------------------------------------------ */

const BEHAVIOURS = [
  {
    title: 'Still life',
    text: 'Nothing changes from one generation to the next, like the block or the beehive.',
  },
  {
    title: 'Oscillator, with its period',
    text: 'The pattern comes back to the same cells after a fixed number of generations.',
  },
  {
    title: 'Spaceship, with speed and direction',
    text: 'The same shape reappears shifted across the grid: “c/4 ↘” for a glider.',
  },
  {
    title: 'Died out',
    text: 'Every cell is gone, and the app tells you at which generation it happened.',
  },
]

function AnalysisSection() {
  return (
    <Section
      eyebrow="Analysis"
      title="Not just an animation: the app tells you what it sees"
      intro="Every generation gets a fingerprint. When a fingerprint comes back, the simulator knows the pattern has settled, and how. A population chart under the grid shows how it got there."
      className="bg-muted/40 border-y"
    >
      <div className="grid items-start gap-10 lg:grid-cols-[1.15fr_1fr]">
        <PopulationDemo rle={rleOf('r-pentomino')} />
        <div>
          <p className="text-muted-foreground text-sm">
            Left: the R-pentomino, five cells that keep changing for 1,103 generations, with its
            population over time. In the simulator, the behaviour panel names what a pattern has
            become:
          </p>
          <ul className="mt-6 space-y-5">
            {BEHAVIOURS.map((b) => (
              <li key={b.title} className="flex gap-3">
                <Radar className="text-brand mt-0.5 size-5 shrink-0" aria-hidden />
                <div>
                  <h3 className="font-semibold">{b.title}</h3>
                  <p className="text-muted-foreground mt-0.5 text-sm">{b.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  )
}

/* ------------------------------------------------------------------------ */

const FEATURES: { icon: React.ElementType; title: string; text: string }[] = [
  {
    icon: MousePointer2,
    title: 'Draw and erase',
    text: 'Paint cells straight onto the grid, then zoom and pan around large patterns. Press D to draw and H to pan.',
  },
  {
    icon: Activity,
    title: 'Play, pause and step',
    text: 'Run from 1 to 120 generations per second, or step one generation at a time with the arrow keys.',
  },
  {
    icon: History,
    title: 'Rewind the timeline',
    text: 'Step back or scrub to any earlier generation. Edit the past and a new branch starts from there.',
  },
  {
    icon: LineChart,
    title: 'Population chart',
    text: 'Live-cell count for every generation, plus the peak, so growth and collapse are easy to spot.',
  },
  {
    icon: Radar,
    title: 'Behaviour detection',
    text: 'Still lifes, oscillator periods and spaceship speeds are recognised automatically.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Rules and grid size',
    text: 'Switch between Conway and four other Life-like rules, and grids from 80×50 up to 640×400.',
  },
  {
    icon: BookOpen,
    title: 'Pattern library',
    text: 'Fifteen classics to load in one click: spaceships, oscillators, a glider gun, methuselahs and still lifes.',
  },
  {
    icon: Save,
    title: 'Your saved patterns',
    text: 'Save work in progress to your account, rename it, and pick up where you left off.',
  },
  {
    icon: ClipboardCopy,
    title: 'RLE import and export',
    text: 'Paste patterns from LifeWiki or Golly, and copy yours back out in the same format.',
  },
]

function FeaturesSection() {
  return (
    <Section
      id="features"
      eyebrow="Features"
      title="Everything you need to take a pattern apart"
      intro="One page holds the grid, the controls, the pattern library and the analysis, so going from “what does this do?” to an answer never means switching tools."
    >
      <div className="grid gap-px overflow-hidden rounded-xl border bg-[var(--border)] sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="bg-background p-6">
            <Icon className="text-brand size-5" aria-hidden />
            <h3 className="mt-4 font-semibold">{title}</h3>
            <p className="text-muted-foreground mt-1.5 text-sm">{text}</p>
          </div>
        ))}
      </div>
    </Section>
  )
}

/* ------------------------------------------------------------------------ */

const VARIANTS = [
  { rule: 'B3/S23', name: 'Conway', text: 'The original. Balanced between growth and decay.' },
  {
    rule: 'B36/S23',
    name: 'HighLife',
    text: 'Adds birth on 6, which gives it a self-copying replicator.',
  },
  {
    rule: 'B2/S',
    name: 'Seeds',
    text: 'No cell survives, and the grid erupts into constant motion.',
  },
  {
    rule: 'B3678/S34678',
    name: 'Day & Night',
    text: 'Live and empty cells behave alike, so patterns work in negative too.',
  },
  {
    rule: 'B3/S012345678',
    name: 'Life without death',
    text: 'Cells never die, so patterns grow into frozen, branching structures.',
  },
]

function RuleVariantsSection() {
  return (
    <Section
      eyebrow="Rule variants"
      title="Change one number, get a different universe"
      intro={
        <p>
          Conway&rsquo;s rule is one of many Life-like rules, each written as B (the neighbour
          counts that bring a cell to life) and S (the counts that keep one alive). The simulator
          runs any of them. Here the same kind of random start runs under five of them.
        </p>
      }
      className="bg-muted/40 border-y"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {VARIANTS.map((v) => (
          <figure key={v.rule} className="bg-card overflow-hidden rounded-xl border">
            <LiveGrid
              rule={v.rule}
              density={v.rule === 'B2/S' ? 0.04 : v.rule === 'B3/S012345678' ? 0.08 : 0.35}
              cols={48}
              rows={48}
              speed={10}
              resetAfter={v.rule === 'B3/S012345678' ? 90 : 300}
              background={DARK}
              className="aspect-square w-full"
              label={`A random soup under the ${v.name} rule`}
            />
            <figcaption className="p-4">
              <h3 className="font-semibold">{v.name}</h3>
              <code className="text-muted-foreground font-mono text-sm">{v.rule}</code>
              <p className="text-muted-foreground mt-2 text-sm">{v.text}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </Section>
  )
}

/* ------------------------------------------------------------------------ */

const GLIDER_RLE = `#N Glider
x = 3, y = 3, rule = B3/S23
bo$2bo$3o!`

function EngineSection() {
  return (
    <Section
      id="engine"
      eyebrow="Under the hood"
      title="A Rust engine, compiled to WebAssembly, running on your machine"
      intro="The simulation doesn't happen on a server. It is a small Rust library compiled to WebAssembly, so every step, edit and rewind happens right in the page."
    >
      <div className="grid gap-5 lg:grid-cols-3">
        <EngineCard icon={Cpu} title="Fast where it counts">
          The grid lives in WebAssembly memory and the page reads it directly, without copying, to
          draw each frame. A 1024×1024 grid advances one generation in about 5 milliseconds.
        </EngineCard>
        <EngineCard icon={History} title="Rewind by recomputing">
          Life is deterministic, so the app keeps a snapshot every few generations and replays
          forward from the nearest one. Snapshots share a memory budget of about 48 MB, so smaller
          grids can rewind further.
        </EngineCard>
        <EngineCard icon={Radar} title="Fingerprints for analysis">
          Each generation gets a state fingerprint and a shape fingerprint. Equal states mean an
          oscillator or still life; an equal shape somewhere else means a spaceship.
        </EngineCard>
      </div>

      <div className="mt-10 grid items-center gap-8 rounded-xl border p-6 lg:grid-cols-[1fr_1.2fr] lg:p-8">
        <div>
          <h3 className="text-xl font-semibold">Open format: RLE in, RLE out</h3>
          <p className="text-muted-foreground mt-3">
            Patterns move in and out as run-length encoded text, the format used by LifeWiki and
            Golly. <code className="font-mono">b</code> is an empty cell,{' '}
            <code className="font-mono">o</code> a live one, <code className="font-mono">$</code>{' '}
            ends a row and a number repeats what follows. Paste a pattern from anywhere, and copy
            your own back out. Nothing is locked into the app.
          </p>
        </div>
        <div className="flex items-center gap-6">
          <pre className="bg-muted flex-1 overflow-x-auto rounded-lg p-4 font-mono text-sm leading-relaxed">
            {GLIDER_RLE}
          </pre>
          <div
            className="grid grid-cols-3 gap-1"
            aria-label="The glider this RLE describes"
            role="img"
          >
            {'010001111'.split('').map((c, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed 3×3 picture
                key={i}
                className={cn('size-6 rounded-sm', c === '1' ? 'bg-brand' : 'bg-muted')}
              />
            ))}
          </div>
        </div>
      </div>
    </Section>
  )
}

function EngineCard({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ElementType
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="bg-card rounded-xl border p-6">
      <Icon className="text-brand size-5" aria-hidden />
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="text-muted-foreground mt-1.5 text-sm">{children}</p>
    </div>
  )
}

/* ------------------------------------------------------------------------ */

const STEPS = [
  {
    title: 'Create a free account',
    text: 'Sign up with your email. You get a one-time code, no password to remember.',
  },
  {
    title: 'Load or draw a pattern',
    text: 'Pick one from the library, paste RLE from LifeWiki, or paint your own on the grid.',
  },
  {
    title: 'Run it, rewind it, save it',
    text: 'Watch the population chart and behaviour panel, step back to interesting moments, and save what you find.',
  },
]

function StepsSection() {
  return (
    <Section eyebrow="Getting started" title="From blank grid to answer in three steps">
      <ol className="grid gap-5 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="relative rounded-xl border p-6">
            <span className="bg-brand/10 text-brand flex size-8 items-center justify-center rounded-full text-sm font-semibold">
              {i + 1}
            </span>
            <h3 className="mt-4 font-semibold">{step.title}</h3>
            <p className="text-muted-foreground mt-1.5 text-sm">{step.text}</p>
          </li>
        ))}
      </ol>

      <div className="mt-12">
        <h3 className="font-semibold">Keyboard shortcuts in the simulator</h3>
        <dl className="mt-4 grid grid-cols-2 gap-x-8 gap-y-3 text-sm sm:grid-cols-3">
          {[
            ['Space', 'Play or pause'],
            ['→', 'Step one generation'],
            ['←', 'Step back one generation'],
            ['D', 'Draw tool'],
            ['H', 'Pan tool'],
            ['F', 'Fit grid to view'],
          ].map(([key, action]) => (
            <div key={key} className="flex items-center gap-3">
              <dt>
                <kbd className="bg-muted min-w-8 rounded border px-2 py-0.5 text-center font-mono text-xs">
                  {key}
                </kbd>
              </dt>
              <dd className="text-muted-foreground">{action}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  )
}

/* ------------------------------------------------------------------------ */

const FAQ = [
  {
    q: 'What is the Game of Life?',
    a: 'A cellular automaton devised by the mathematician John Conway in 1970. A grid of cells evolves in generations following four rules about how many live neighbours each cell has. It is a “zero-player game”: the only input is the starting pattern.',
  },
  {
    q: 'Do I need to install anything?',
    a: 'No. The app runs in any modern browser. The simulation engine is WebAssembly, which every current browser supports.',
  },
  {
    q: 'Why do I need an account?',
    a: 'Your account holds the patterns you save, so you can come back to them later, on any device. Signing in uses a one-time code sent to your email.',
  },
  {
    q: 'Can I use patterns from LifeWiki or Golly?',
    a: 'Yes. Copy the RLE text of any pattern and paste it into the simulator. If the RLE names a different Life-like rule, the simulator switches to it. You can copy any pattern back out as RLE too.',
  },
  {
    q: 'Is the grid infinite?',
    a: 'No. The grid has a fixed size, from 80×50 up to 640×400 cells, and its edges either wrap around to the opposite side or stay permanently empty.',
  },
  {
    q: 'How far back can I rewind?',
    a: 'It depends on the grid size. Rewind snapshots share a budget of about 48 MB, so a small grid keeps a much longer history than the largest one.',
  },
  {
    q: 'Which rules are supported?',
    a: 'Any Life-like rule in B/S notation. Conway, HighLife, Seeds, Day & Night and Life without death are one click away, and RLE patterns can bring their own rule.',
  },
]

function FaqSection() {
  return (
    <Section id="faq" eyebrow="FAQ" title="Questions, answered" className="bg-muted/40 border-y">
      <div className="divide-y rounded-xl border bg-[var(--card)]">
        {FAQ.map((item) => (
          <details key={item.q} className="group px-6 py-4">
            <summary className="flex list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
              {item.q}
              <span
                aria-hidden
                className="text-muted-foreground text-xl leading-none transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="text-muted-foreground mt-3 max-w-3xl text-sm">{item.a}</p>
          </details>
        ))}
      </div>
    </Section>
  )
}

/* ------------------------------------------------------------------------ */

function FinalCta({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="px-6 py-24">
      <div
        className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-2xl px-8 py-16 text-center text-white sm:py-20"
        style={{ background: DARK }}
      >
        <LiveGrid
          trail
          reseedOnSettle
          density={0.18}
          cell={8}
          speed={12}
          className="absolute inset-0 -z-10 opacity-70"
          label="A random Game of Life soup evolving behind the text"
        />
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,oklch(0.16_0.02_270/0.92)_25%,transparent_75%)]" />
        <h2 className="mx-auto max-w-2xl text-3xl font-semibold text-balance sm:text-4xl">
          What will your pattern turn into?
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-white/75">
          Draw five cells or paste a famous pattern, press play, and find out.
        </p>
        <div className="mt-8 flex justify-center">
          <PrimaryCta signedIn={signedIn} />
        </div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="border-t">
      <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col gap-4 px-6 py-8 text-sm sm:flex-row sm:items-center sm:justify-between">
        <AuthLogo />
        <nav aria-label="Footer" className="flex flex-wrap gap-5">
          <Link to="/auth/login" className="hover:text-foreground">
            Sign in
          </Link>
          <Link to="/auth/register" className="hover:text-foreground">
            Create account
          </Link>
          <a href="/terms" className="hover:text-foreground">
            Terms
          </a>
          <a href="/privacy" className="hover:text-foreground">
            Privacy
          </a>
        </nav>
        <p>Named after John Conway&rsquo;s 1970 Game of Life.</p>
      </div>
    </footer>
  )
}
