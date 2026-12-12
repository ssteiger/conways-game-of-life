import { cn } from '@conways-game-of-life/ui'
import { createFileRoute, getRouteApi } from '@tanstack/react-router'

import { LiveGrid } from '../-site/LiveGrid'
import { NeighbourhoodPlayground } from '../-site/NeighbourhoodPlayground'
import { KINDS, RULE_VARIANTS, countOfKind } from '../-site/content'
import {
  Container,
  CtaBox,
  Display,
  INK,
  Label,
  ListHeader,
  NumberedRow,
  PageHero,
  Split,
} from '../-site/ui'

export const Route = createFileRoute('/_site/rules')({
  head: () => ({
    meta: [
      { title: 'The rules of the Game of Life' },
      {
        name: 'description',
        content:
          "How Conway's Game of Life works: four rules about neighbours, applied to every cell at once, and what B3/S23 means.",
      },
    ],
  }),
  component: RulesPage,
})

const site = getRouteApi('/_site')

const RULES = [
  {
    name: 'Loneliness',
    text: 'A live cell with fewer than two live neighbours dies.',
    before: '000010100',
    after: false,
  },
  {
    name: 'Survival',
    text: 'A live cell with two or three live neighbours lives on.',
    before: '100010001',
    after: true,
  },
  {
    name: 'Crowding',
    text: 'A live cell with more than three live neighbours dies.',
    before: '101010101',
    after: false,
  },
  {
    name: 'Birth',
    text: 'An empty cell with exactly three live neighbours comes alive.',
    before: '101000010',
    after: true,
  },
]

function Mini({ before, after }: { before: string; after: boolean }) {
  return (
    <div className="flex items-center gap-4" aria-hidden>
      <div className="grid grid-cols-3 gap-1">
        {before.split('').map((c, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed 3×3 picture
            key={i}
            className={cn(
              'size-7',
              c === '1' ? 'bg-white' : 'bg-white/10',
              i === 4 && 'outline outline-1 outline-offset-2 outline-white/70',
            )}
          />
        ))}
      </div>
      <span className="text-white/60">→</span>
      <div
        className={cn(
          'size-7 outline outline-1 outline-offset-2 outline-white/70',
          after ? 'bg-white' : 'bg-white/10',
        )}
      />
    </div>
  )
}

function RulesPage() {
  const { signedIn } = site.useLoaderData()
  return (
    <>
      <PageHero
        label="The rules"
        title="Alive or empty. Four rules decide which."
        aside={
          <p>
            The Game of Life takes place on a grid of square cells. Each cell is either alive or
            empty, and each has eight neighbours: the cells that touch it, including diagonally.
            Every generation, the same four rules are applied to every cell.
          </p>
        }
      />

      <section className="pb-20">
        <Container>
          <div className="grid border-t border-l border-white/20 sm:grid-cols-2 lg:grid-cols-4">
            {RULES.map((rule, i) => (
              <div
                key={rule.name}
                className="flex min-h-80 flex-col justify-between border-r border-b border-white/20 p-7"
              >
                <div className="flex items-start justify-between">
                  <Mini before={rule.before} after={rule.after} />
                  <span className="font-mono text-xs text-white/60">
                    _{String(i + 1).padStart(3, '0')}
                  </span>
                </div>
                <div>
                  <h2 className="text-4xl font-medium tracking-[-0.05em]">{rule.name}</h2>
                  <p className="mt-3 text-[15px] text-white/75">{rule.text}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-6 text-sm text-white/60">
            In each picture the outlined centre cell is the one being decided; the single square on
            the right is that cell in the next generation.
          </p>
        </Container>
      </section>

      <Split label="Try it yourself" className="border-t border-white/10">
        <Display className="max-w-4xl">Build a neighbourhood, see the verdict.</Display>
        <div className="mt-10">
          <NeighbourhoodPlayground />
        </div>
      </Split>

      <Split label="All at once" className="border-t border-white/10">
        <div className="grid gap-12 lg:grid-cols-2">
          <div className="space-y-5 text-[15px] leading-relaxed text-white/80">
            <Display className="text-[clamp(2.25rem,4vw,3.75rem)] text-white">
              Every cell, every generation, simultaneously.
            </Display>
            <p>
              The rules look at the current generation only. Every cell&rsquo;s fate is worked out
              from the same snapshot, and then the whole grid switches to the next generation at
              once. A cell that is born this turn doesn&rsquo;t count as a neighbour until the next
              one.
            </p>
            <p>
              That is why a pattern can be stepped backwards in the app: the past is never changed
              by the present, so the simulator can keep snapshots and replay forwards from them.
            </p>
            <p>
              On an infinite grid there are no edges. The app uses a finite grid, so it gives you
              two choices: edges that wrap around to the other side, like the surface of a doughnut,
              or edges where cells stay empty forever.
            </p>
          </div>
          <div className="space-y-5 text-[15px] leading-relaxed text-white/80">
            <Display className="text-[clamp(2.25rem,4vw,3.75rem)] text-white">B3/S23</Display>
            <p>
              Life-like rules are written in a short notation.{' '}
              <strong className="text-white">B</strong> lists the neighbour counts that bring an
              empty cell to life; <strong className="text-white">S</strong> lists the counts that
              let a live cell survive. Everything else dies or stays empty.
            </p>
            <p>
              Conway&rsquo;s rule is B3/S23: born with exactly 3 neighbours, survives with 2 or 3.
              The four rules above are just that line, spelled out. Change a number and you get a
              different universe.
            </p>
          </div>
        </div>
      </Split>

      <section className="border-t border-white/10 py-20">
        <Container>
          <Label>Rule variants</Label>
          <Display className="mt-6 max-w-4xl">Change one number, get a different universe.</Display>
          <div className="mt-12 grid border-t border-l border-white/20 sm:grid-cols-2 lg:grid-cols-4">
            {RULE_VARIANTS.map((v) => (
              <figure key={v.rule} className="border-r border-b border-white/20">
                <LiveGrid
                  rule={v.rule}
                  density={v.density}
                  cols={48}
                  rows={48}
                  speed={10}
                  resetAfter={v.resetAfter}
                  background={INK}
                  className="aspect-square w-full"
                  label={`A random soup under the ${v.name} rule`}
                />
                <figcaption className="border-t border-white/20 p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-xl font-medium tracking-[-0.03em]">{v.name}</span>
                    <code className="font-mono text-xs text-white/60">{v.rule}</code>
                  </div>
                  <p className="mt-2 text-sm text-white/70">{v.text}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-t border-white/10 py-20">
        <Container>
          <ListHeader label="What emerges" left="Kinds of pattern" right="In the library" />
          {KINDS.map((k, i) => (
            <NumberedRow
              key={k.kind}
              index={i + 1}
              title={k.plural}
              count={countOfKind(k.kind)}
              detail={k.text}
              to={`/patterns#${k.slug}`}
            />
          ))}
        </Container>
      </section>

      <CtaBox
        signedIn={signedIn}
        title="Put the rules to work."
        text="Draw a few cells on the grid and step through the generations one at a time."
      />
    </>
  )
}
