import { createFileRoute, getRouteApi } from '@tanstack/react-router'

import { PopulationDemo } from '../-site/PopulationDemo'
import { patternShow } from '../-site/content'
import {
  Container,
  CtaBox,
  Display,
  Label,
  ListHeader,
  NumberedRow,
  PageHero,
  Split,
  Stat,
} from '../-site/ui'

export const Route = createFileRoute('/_site/features')({
  head: () => ({
    meta: [
      { title: 'The Game of Life app: simulator, analysis and pattern library' },
      {
        name: 'description',
        content:
          'Draw, play, rewind and analyse Game of Life patterns, with a pattern library, saved patterns and RLE import and export.',
      },
    ],
  }),
  component: FeaturesPage,
})

const site = getRouteApi('/_site')

const FEATURES = [
  {
    title: 'Draw and erase',
    tag: 'D / H',
    text: 'Paint cells straight onto the grid, then zoom and pan around large patterns.',
  },
  {
    title: 'Play and step',
    tag: '1–120/s',
    text: 'Run at any speed up to 120 generations per second, or step one generation at a time.',
  },
  {
    title: 'Rewind',
    tag: '←',
    text: 'Step back or scrub to any earlier generation. Edit the past and a new branch starts there.',
  },
  {
    title: 'Population chart',
    tag: 'Live',
    text: 'The live-cell count of every generation, plus the peak, so growth and collapse are easy to spot.',
  },
  {
    title: 'Behaviour detection',
    tag: 'Auto',
    text: 'Still lifes, oscillator periods and spaceship speeds and directions are recognised as they happen.',
  },
  {
    title: 'Rules and grid size',
    tag: '5 × 4',
    text: 'Five Life-like rules one click away, any other in B/S notation, and four grid sizes up to 640×400.',
  },
  {
    title: 'Pattern library',
    tag: '15',
    text: 'Classic spaceships, oscillators, a glider gun, methuselahs and still lifes, with thumbnails and search. Open one to run it.',
  },
  {
    title: 'My patterns',
    tag: 'Yours',
    text: 'Everything you saved from the simulator or imported, in one place. Rename, sort by kind, and pick up where you left off on any device.',
  },
  {
    title: 'Import and export',
    tag: 'RLE',
    text: 'Bring patterns in from LifeWiki, Golly and other Life programs, and take yours out as RLE text or a PNG picture.',
  },
  {
    title: 'Analysis',
    tag: 'Off screen',
    text: 'Run a pattern off screen and find out what it becomes: its population over time, and whether it ends as a still life, an oscillator or a spaceship.',
  },
  {
    title: 'Rule lab',
    tag: 'Side by side',
    text: 'One starting pattern under several rules at once, so you can see exactly what changing a single number does.',
  },
  {
    title: 'Challenges',
    tag: 'Puzzles',
    text: 'Small puzzles that teach how Life behaves: build a still life, make something blink, launch a ship, make a pattern vanish. Draw an answer and check it.',
  },
  {
    title: 'Simulator settings',
    tag: 'Defaults',
    text: 'Choose the grid size, edges, rule and speed the simulator starts with each time it opens.',
  },
]

const SHORTCUTS = [
  ['Space', 'Play or pause'],
  ['→', 'Step one generation'],
  ['←', 'Step back one generation'],
  ['D', 'Draw tool'],
  ['H', 'Pan tool'],
  ['F', 'Fit the grid to the view'],
]

const GLIDER_RLE = `#N Glider
x = 3, y = 3, rule = B3/S23
bo$2bo$3o!`

function FeaturesPage() {
  const { signedIn } = site.useLoaderData()
  return (
    <>
      <PageHero
        label="The app"
        title="From “what does this do?” to an answer, on one page."
        aside={
          <p>
            The simulator puts the grid, the controls, the pattern library and the analysis side by
            side. The engine is a small Rust library compiled to WebAssembly, so it all runs on your
            own machine and every step feels instant.
          </p>
        }
      >
        <div className="mt-16 grid grid-cols-2 gap-x-10 md:grid-cols-4">
          <Stat value="120" label="Generations per second, at most" />
          <Stat value="5 ms" label="Per generation on a 1024×1024 grid" />
          <Stat value="48 MB" label="Memory budget for rewinding" />
          <Stat value="0" label="Servers involved in the simulation" />
        </div>
      </PageHero>

      <section className="border-t border-white/10 py-20">
        <Container>
          <ListHeader label="Features" left="What you can do" right="At a glance" />
          {FEATURES.map((f, i) => (
            <NumberedRow
              key={f.title}
              index={i + 1}
              title={f.title}
              count={f.tag}
              detail={f.text}
            />
          ))}
        </Container>
      </section>

      <Split label="Analysis" className="border-t border-white/10">
        <div className="grid items-start gap-12 xl:grid-cols-[1.3fr_1fr]">
          <PopulationDemo rle={patternShow('r-pentomino').pattern.rle} />
          <div className="space-y-5 text-[15px] leading-relaxed text-white/80">
            <Display className="text-[clamp(2.25rem,4vw,3.75rem)] text-white">
              It tells you what it sees.
            </Display>
            <p>
              Each generation gets two fingerprints: one of its exact cells and one of its shape.
              When the same cells come back, the pattern is a still life or an oscillator, and the
              gap between them is its period.
            </p>
            <p>
              When the same shape comes back somewhere else, the pattern is a spaceship. The
              distance and the time give its speed, like c/4 for a glider heading down and to the
              right.
            </p>
          </div>
        </div>
      </Split>

      <Split label="Under the hood" className="border-t border-white/10">
        <div className="grid border-t border-l border-white/20 md:grid-cols-3">
          {[
            {
              title: 'Rust, compiled to WebAssembly',
              text: 'The grid lives in WebAssembly memory. The page reads it directly, without copying, to draw each frame.',
            },
            {
              title: 'Rewind by replaying',
              text: 'Life is deterministic, so the app keeps a snapshot every few generations and replays forward from the nearest one.',
            },
            {
              title: 'Open format',
              text: 'Patterns go in and out as RLE text, the format of LifeWiki and Golly. Nothing is locked into the app.',
            },
          ].map((card) => (
            <div
              key={card.title}
              className="flex min-h-56 flex-col justify-end border-r border-b border-white/20 p-7"
            >
              <h3 className="text-2xl font-medium tracking-[-0.035em]">{card.title}</h3>
              <p className="mt-3 text-[15px] text-white/75">{card.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 grid gap-8 border border-white/20 p-7 lg:grid-cols-2 lg:items-center">
          <div className="space-y-3 text-[15px] text-white/80">
            <h3 className="text-2xl font-medium tracking-[-0.035em] text-white">Reading RLE</h3>
            <p>
              <code className="font-mono">b</code> is an empty cell,{' '}
              <code className="font-mono">o</code> a live one, <code className="font-mono">$</code>{' '}
              ends a row, and a number repeats what follows. The header gives the size and the rule.
            </p>
          </div>
          <div className="flex items-center gap-8">
            <pre className="flex-1 overflow-x-auto bg-white/5 p-5 font-mono text-sm leading-relaxed">
              {GLIDER_RLE}
            </pre>
            <div
              className="grid grid-cols-3 gap-1"
              role="img"
              aria-label="The glider this RLE describes"
            >
              {'010001111'.split('').map((c, i) => (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: fixed 3×3 picture
                  key={i}
                  className={c === '1' ? 'size-7 bg-white' : 'size-7 bg-white/10'}
                />
              ))}
            </div>
          </div>
        </div>
      </Split>

      <Split label="Keyboard" className="border-t border-white/10">
        <dl className="grid border-t border-l border-white/20 sm:grid-cols-2 lg:grid-cols-3">
          {SHORTCUTS.map(([key, action]) => (
            <div
              key={key}
              className="flex items-center gap-5 border-r border-b border-white/20 p-6"
            >
              <dt>
                <kbd className="inline-flex min-w-12 justify-center bg-white px-3 py-1 font-mono text-sm text-black">
                  {key}
                </kbd>
              </dt>
              <dd className="text-[15px]">{action}</dd>
            </div>
          ))}
        </dl>
      </Split>

      <Split label="Getting started" className="border-t border-white/10">
        <ol className="grid border-t border-l border-white/20 md:grid-cols-3">
          {[
            [
              'Create a free account',
              'Sign up with your email. You get a one-time code, no password.',
            ],
            ['Load or draw a pattern', 'Pick one from the library, paste RLE, or paint your own.'],
            [
              'Run, rewind, save',
              'Watch the chart and the behaviour panel, step back, and save what you find.',
            ],
          ].map(([title, text], i) => (
            <li
              key={title}
              className="flex min-h-56 flex-col justify-between border-r border-b border-white/20 p-7"
            >
              <span className="text-6xl font-medium tracking-[-0.06em]">{i + 1}</span>
              <div>
                <h3 className="text-2xl font-medium tracking-[-0.035em]">{title}</h3>
                <p className="mt-2 text-[15px] text-white/75">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Split>

      <CtaBox
        signedIn={signedIn}
        title="Ready when you are."
        text="Create an account in under a minute and start with any pattern from the library."
      />
    </>
  )
}
