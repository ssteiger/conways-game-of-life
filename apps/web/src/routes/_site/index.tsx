import { createFileRoute, getRouteApi } from '@tanstack/react-router'

import { LiveGrid } from '../-site/LiveGrid'
import { NeighbourhoodPlayground } from '../-site/NeighbourhoodPlayground'
import { PopulationDemo } from '../-site/PopulationDemo'
import { FAQ, HISTORY, SITE_SHOWS, patternShow } from '../-site/content'
import { GLOSSARY } from '../-site/glossary'
import {
  Container,
  CtaBox,
  CtaButton,
  Display,
  FaqGrid,
  INK,
  Label,
  ListHeader,
  NumberedRow,
  Split,
  Stat,
} from '../-site/ui'

export const Route = createFileRoute('/_site/')({
  head: () => ({
    meta: [
      { title: "Game of Life: explore, analyse and save Conway's patterns" },
      {
        name: 'description',
        content:
          "Learn Conway's Game of Life, then draw or load a pattern, run it, rewind it and see what it does. A Rust and WebAssembly engine that runs in your browser.",
      },
    ],
  }),
  component: HomePage,
})

const site = getRouteApi('/_site')

function HomePage() {
  const { signedIn } = site.useLoaderData()

  return (
    <>
      <section className="pt-16 sm:pt-24">
        <Container>
          <Label>Conway&rsquo;s Game of Life</Label>
          <div className="mt-8 grid gap-12 lg:grid-cols-2">
            <Display as="h1" className="text-[clamp(3rem,7.4vw,7rem)]">
              Four rules. Endless&nbsp;patterns. One grid in your browser.
            </Display>
            <div className="flex flex-col justify-end gap-14">
              <div className="max-w-md space-y-6 lg:ml-auto">
                <p className="text-[15px] leading-snug text-white/80">
                  The Game of Life is a grid of cells that live or die by four simple rules. This
                  site explains how it works and where it came from. The app lets you draw any
                  pattern, run it forwards and backwards, and find out what it becomes.
                </p>
                {signedIn ? (
                  <CtaButton to="/simulator">Open the simulator</CtaButton>
                ) : (
                  <CtaButton to="/auth/register">Start exploring</CtaButton>
                )}
              </div>
              <div className="grid grid-cols-2 gap-x-10">
                <Stat value="4" label="Rules decide every cell" />
                <Stat value="1970" label="The year Conway invented it" />
                <Stat value="15" label="Classic patterns in the library" />
                <Stat value="120" label="Generations per second, at full speed" />
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section aria-label="A live Game of Life" className="py-10">
        <LiveGrid
          trail
          reseedOnSettle
          resetAfter={1500}
          cell={12}
          speed={10}
          density={0.2}
          background={INK}
          className="h-[280px] w-full sm:h-[360px]"
          label="A random Game of Life soup evolving across the page"
        />
      </section>

      <section className="py-20">
        <Container>
          <ListHeader label="Explore the site" left="Pages" right="Inside" />
          <NumberedRow
            index={1}
            title="The rules"
            to="/rules"
            count={4}
            detail="Birth, survival, loneliness and crowding, with a neighbourhood you can click."
          />
          <NumberedRow
            index={2}
            title="Patterns"
            to="/patterns"
            count={SITE_SHOWS.length}
            detail="Still lifes, oscillators, spaceships, a gun, methuselahs and patterns that grow forever, all running live."
          />
          <NumberedRow
            index={3}
            title="History"
            to="/history"
            count={HISTORY.length}
            detail="From von Neumann’s self-copying machines to the proof in 2023 that every period exists."
          />
          <NumberedRow
            index={4}
            title="The science"
            to="/science"
            count={8}
            detail="The speed of light, computers built from gliders, questions with no answer and patterns with no past."
          />
          <NumberedRow
            index={5}
            title="Glossary"
            to="/glossary"
            count={GLOSSARY.length}
            detail="From ash to twins: the words Life enthusiasts use, in plain language."
          />
          <NumberedRow
            index={6}
            title="The app"
            to="/features"
            count={13}
            detail="Draw, play, rewind, analyse, compare rules, solve challenges and save, on a Rust engine compiled to WebAssembly."
          />
          <NumberedRow
            index={7}
            title="FAQ"
            to="/faq"
            count={FAQ.length}
            detail="Short answers about Life, the science, the app, accounts and patterns."
          />
        </Container>
      </section>

      <Split label="Try the rules">
        <Display className="max-w-4xl">Every cell counts its eight neighbours.</Display>
        <p className="mt-6 max-w-2xl text-[15px] text-white/75">
          The number of live neighbours decides whether a cell is alive in the next generation.
          Click the cells below to change the neighbourhood and see which rule applies.
        </p>
        <div className="mt-10">
          <NeighbourhoodPlayground />
        </div>
      </Split>

      <Split label="See what it's doing" className="border-t border-white/10">
        <div className="grid items-start gap-12 xl:grid-cols-[1.3fr_1fr]">
          <PopulationDemo rle={patternShow('r-pentomino').pattern.rle} />
          <div>
            <Display as="h2" className="text-[clamp(2.25rem,4vw,3.75rem)]">
              Not just an animation.
            </Display>
            <p className="mt-6 text-[15px] text-white/75">
              Five cells, the R-pentomino, keep changing for 1,103 generations. The simulator tracks
              the population of every generation and tells you when a pattern has settled into a
              still life, an oscillator with a period, or a spaceship with a speed.
            </p>
          </div>
        </div>
      </Split>

      <section className="py-20">
        <Container>
          <Label>Frequently asked questions</Label>
          <div className="mt-8">
            <FaqGrid
              defaultOpen={2}
              items={FAQ.slice(0, 6).map((item) => ({
                q: item.q,
                a: item.a.map((p) => <p key={p}>{p}</p>),
              }))}
            />
          </div>
        </Container>
      </section>

      <CtaBox
        signedIn={signedIn}
        title="What will your pattern turn into?"
        text="Draw five cells or paste a famous pattern, press play, and find out."
      />
    </>
  )
}
