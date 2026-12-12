import { createFileRoute, getRouteApi } from '@tanstack/react-router'

import { HISTORY } from '../-site/content'
import { Container, CtaBox, Display, Label, PageHero, Split, Stat } from '../-site/ui'

export const Route = createFileRoute('/_site/history')({
  head: () => ({
    meta: [
      { title: 'A short history of the Game of Life' },
      {
        name: 'description',
        content:
          "From von Neumann's self-copying machines and Conway's invention to the glider gun, Hashlife, Gemini, the first knightship and the 2023 proof that every period exists.",
      },
    ],
  }),
  component: HistoryPage,
})

const site = getRouteApi('/_site')

function HistoryPage() {
  const { signedIn } = site.useLoaderData()
  return (
    <>
      <PageHero
        label="History"
        title="Half a century of finding out what four rules can do."
        aside={
          <p>
            John Conway set out to find the simplest rules that still lead somewhere surprising.
            More than fifty years later, people are still discovering new patterns in his grid.
          </p>
        }
      >
        <div className="mt-16 grid grid-cols-2 gap-x-10 md:grid-cols-4">
          <Stat value="1970" label="Life first published" />
          <Stat value="$50" label="Conway’s prize for endless growth" />
          <Stat value="2" label="States per cell, down from von Neumann’s 29" />
          <Stat value="2023" label="Proof that every period exists" />
        </div>
      </PageHero>

      <section className="border-t border-white/10 py-20">
        <Container>
          <div className="grid grid-cols-[1fr_auto] items-end gap-6 border-b border-white/20 pb-5 md:grid-cols-[1fr_3fr_auto]">
            <Label className="hidden md:flex">Timeline</Label>
            <span className="text-xl tracking-tight">(Year)</span>
            <span className="text-xl tracking-tight">(Milestone)</span>
          </div>
          <ol>
            {HISTORY.map((item, i) => (
              <li
                key={`${item.year}-${item.title}`}
                className="grid grid-cols-[3.5rem_1fr] gap-4 md:grid-cols-[1fr_3fr]"
              >
                <span className="pt-8 font-mono text-xs text-white/70">
                  _{String(i + 1).padStart(3, '0')}
                </span>
                <div className="grid gap-4 border-b border-white/20 py-6 lg:grid-cols-[minmax(0,14rem)_1fr_auto] lg:gap-10">
                  <span className="text-[clamp(2.5rem,5vw,4.5rem)] leading-none font-medium tracking-[-0.06em] tabular-nums">
                    {item.year}
                  </span>
                  <div className="lg:pt-2">
                    <h2 className="text-2xl font-medium tracking-[-0.035em]">{item.title}</h2>
                    <p className="mt-2 max-w-2xl text-[15px] text-white/75">{item.text}</p>
                  </div>
                  <span className="self-start justify-self-start rounded-full bg-white px-3 py-0.5 text-sm font-medium text-black lg:mt-2 lg:justify-self-end">
                    {item.tag}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <Split label="Why it matters" className="border-t border-white/10">
        <Display className="max-w-4xl">Simple rules, complex results.</Display>
        <div className="mt-8 grid max-w-4xl gap-6 text-[15px] leading-relaxed text-white/80 md:grid-cols-2">
          <p>
            Life became the best-known example of emergence: rich, lifelike behaviour that nobody
            programmed in, arising from a rule small enough to write on a napkin. It helped make
            cellular automata a field of study in mathematics, computer science and physics.
          </p>
          <p>
            It is also a reminder that knowing the rules is not the same as knowing the outcome. For
            most patterns, the only way to find out what happens is to run them, which is exactly
            what the app is for.
          </p>
        </div>
      </Split>

      <CtaBox
        signedIn={signedIn}
        title="Run the patterns that made history."
        text="The glider, the Gosper glider gun and the R-pentomino are all in the app's library."
      />
    </>
  )
}
