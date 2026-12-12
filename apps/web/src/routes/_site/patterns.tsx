import { createFileRoute, getRouteApi } from '@tanstack/react-router'

import { LiveGrid } from '../-site/LiveGrid'
import { KINDS, PATTERN_SHOWS, countOfKind } from '../-site/content'
import { Container, CtaBox, Display, INK, Label, PageHero, Stat } from '../-site/ui'

export const Route = createFileRoute('/_site/patterns')({
  head: () => ({
    meta: [
      { title: 'Game of Life patterns: still lifes, oscillators, spaceships and more' },
      {
        name: 'description',
        content:
          'Fifteen classic Game of Life patterns, running live: the glider, spaceships, the pulsar, the Gosper glider gun, methuselahs and still lifes.',
      },
    ],
  }),
  component: PatternsPage,
})

const site = getRouteApi('/_site')

/** Running number of each pattern on this page, in the order the sections show them. */
const NUMBER = new Map(
  KINDS.flatMap((k) => PATTERN_SHOWS.filter((s) => s.pattern.kind === k.kind)).map((s, i) => [
    s.pattern.id,
    i + 1,
  ]),
)

function PatternsPage() {
  const { signedIn } = site.useLoaderData()
  return (
    <>
      <PageHero
        label="Patterns"
        title="Some sit still. Some blink. Some fly."
        aside={
          <p>
            Since 1970, Life enthusiasts have named and catalogued thousands of patterns. These
            fifteen classics are all in the app&rsquo;s library, one click away, and each one below
            is running live on the same engine the simulator uses.
          </p>
        }
      >
        <div className="mt-16 grid grid-cols-2 gap-x-10 md:grid-cols-5">
          {KINDS.map((k) => (
            <a key={k.kind} href={`#${k.slug}`} className="hover:opacity-80">
              <Stat value={countOfKind(k.kind)} label={k.plural} />
            </a>
          ))}
        </div>
      </PageHero>

      {KINDS.map((k) => {
        const shows = PATTERN_SHOWS.filter((s) => s.pattern.kind === k.kind)
        return (
          <section key={k.kind} id={k.slug} className="scroll-mt-20 border-t border-white/10 py-20">
            <Container>
              <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:items-end">
                <div>
                  <Label>
                    {k.plural} ({shows.length})
                  </Label>
                  <Display className="mt-6">{k.plural}</Display>
                </div>
                <p className="max-w-xl text-[15px] text-white/75 lg:justify-self-end">{k.text}</p>
              </div>
              <div className="mt-12 grid border-t border-l border-white/20 sm:grid-cols-2 lg:grid-cols-3">
                {shows.map((s) => {
                  const index = NUMBER.get(s.pattern.id) ?? 0
                  return (
                    <figure key={s.pattern.id} className="border-r border-b border-white/20">
                      <LiveGrid
                        rle={s.pattern.rle}
                        cols={s.cols}
                        rows={s.rows}
                        speed={s.speed}
                        wrap={s.wrap}
                        resetAfter={s.resetAfter}
                        background={INK}
                        className="aspect-[8/5] w-full"
                        label={`${s.pattern.name}, running`}
                      />
                      <figcaption className="border-t border-white/20 p-6">
                        <div className="flex items-baseline justify-between gap-4">
                          <h3 className="text-2xl font-medium tracking-[-0.04em]">
                            {s.pattern.name}
                          </h3>
                          <span className="font-mono text-xs text-white/60">
                            _{String(index).padStart(3, '0')}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-white/75">{s.fact}</p>
                      </figcaption>
                    </figure>
                  )
                })}
              </div>
            </Container>
          </section>
        )
      })}

      <CtaBox
        signedIn={signedIn}
        title="Load any of them in one click."
        text="Open a pattern from the library, then step through it, rewind it, or edit it and see what changes."
      />
    </>
  )
}
