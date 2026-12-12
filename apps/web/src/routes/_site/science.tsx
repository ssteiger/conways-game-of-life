import { createFileRoute, getRouteApi } from '@tanstack/react-router'

import { LiveGrid } from '../-site/LiveGrid'
import { patternShow } from '../-site/content'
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
  Stat,
} from '../-site/ui'

export const Route = createFileRoute('/_site/science')({
  head: () => ({
    meta: [
      { title: 'The science of the Game of Life: speed of light, computation and proofs' },
      {
        name: 'description',
        content:
          'Why nothing in Life outruns c/2, how gliders become logic gates, why the future is undecidable, Gardens of Eden, omniperiodicity and glider synthesis.',
      },
    ],
  }),
  component: SciencePage,
})

const site = getRouteApi('/_site')

const TOPICS = [
  { id: 'speed', title: 'Speed of light', count: 'c' },
  { id: 'computation', title: 'Computation', count: 'TM' },
  { id: 'undecidable', title: 'Undecidability', count: '?' },
  { id: 'eden', title: 'Gardens of Eden', count: '57' },
  { id: 'periods', title: 'Every period', count: '∞' },
  { id: 'synthesis', title: 'Glider synthesis', count: '15' },
  { id: 'soups', title: 'Soups and ash', count: '%' },
  { id: 'growth', title: 'Growth', count: 't²' },
]

const RECORDS = [
  { value: '5', label: 'Cells in the smallest spaceship, the glider' },
  { value: '10', label: 'Fewest cells in a pattern that grows forever' },
  { value: '57', label: 'Cells in the smallest known Garden of Eden' },
  { value: '15', label: 'Gliders enough to build anything that gliders can build' },
  { value: '17,331', label: 'Generations the nine-cell “rabbits” take to settle' },
  { value: '262,144', label: 'Life-like rules, of which Conway’s is one' },
]

function SciencePage() {
  const { signedIn } = site.useLoaderData()
  const glider = patternShow('glider')
  const lwss = patternShow('lwss')
  return (
    <>
      <PageHero
        label="The science"
        title="A universe with its own physics."
        aside={
          <p>
            Four rules turn out to be enough for a speed of light, working computers, questions
            nobody can ever answer, and proofs that took fifty years. Here is what mathematicians
            and enthusiasts have learned about Conway&rsquo;s universe.
          </p>
        }
      >
        <div className="mt-16 grid gap-x-10 sm:grid-cols-2 md:grid-cols-3">
          {RECORDS.map((r) => (
            <Stat key={r.label} value={r.value} label={r.label} />
          ))}
        </div>
      </PageHero>

      <section className="border-t border-white/10 py-20">
        <Container>
          <ListHeader label="On this page" left="Topic" right="Key" />
          {TOPICS.map((t, i) => (
            <NumberedRow key={t.id} index={i + 1} title={t.title} count={t.count} to={`#${t.id}`} />
          ))}
        </Container>
      </section>

      <Split label="01 Speed of light" className="border-t border-white/10">
        <div id="speed" className="scroll-mt-28">
          <Display className="max-w-4xl">Nothing outruns c.</Display>
          <div className="mt-8 grid max-w-4xl gap-6 text-[15px] leading-relaxed text-white/80 md:grid-cols-2">
            <p>
              A cell only looks at its eight neighbours, so news of a change can spread at most one
              cell per generation. Life fans call this speed <strong>c</strong>, the speed of light,
              and measure everything that moves as a fraction of it.
            </p>
            <p>
              A spaceship in empty space is slower still. Conway proved that nothing can cross empty
              space faster than <strong>c/2</strong> straight across or <strong>c/4</strong>{' '}
              diagonally. The lightweight spaceship and the glider sit exactly at those limits.
              Faster signals do exist, but only along prepared tracks of stable cells.
            </p>
          </div>
          <div className="mt-12 grid max-w-4xl border-t border-l border-white/20 sm:grid-cols-2">
            {[
              { show: glider, speed: 'c/4 diagonal' },
              { show: lwss, speed: 'c/2 orthogonal' },
            ].map(({ show, speed }) => (
              <figure key={show.pattern.id} className="border-r border-b border-white/20">
                <LiveGrid
                  rle={show.pattern.rle}
                  cols={show.cols}
                  rows={show.rows}
                  speed={show.speed}
                  wrap
                  background={INK}
                  className="aspect-[8/5] w-full"
                  label={`${show.pattern.name}, moving at ${speed}`}
                />
                <figcaption className="flex items-baseline justify-between gap-4 border-t border-white/20 p-5">
                  <span className="text-xl font-medium tracking-[-0.03em]">
                    {show.pattern.name}
                  </span>
                  <code className="font-mono text-xs text-white/60">{speed}</code>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </Split>

      <Split label="02 Computation" className="border-t border-white/10">
        <div id="computation" className="scroll-mt-28">
          <Display className="max-w-4xl">Gliders are bits. Collisions are logic.</Display>
          <div className="mt-8 grid max-w-4xl gap-6 text-[15px] leading-relaxed text-white/80 md:grid-cols-2">
            <p>
              A stream of gliders from a gun can stand for ones and zeros: a glider is a 1, a gap is
              a 0. Cross two streams at the right angle and the gliders destroy each other, which
              acts like a NOT or an AND gate. Eaters, reflectors and memory cells built from blocks
              do the rest.
            </p>
            <p>
              In 1982 Berlekamp, Conway and Guy showed that this is enough to build any computer.
              Since then people have built a Turing machine (Paul Rendell, 2000), a pattern that
              prints the digits of pi (Adam P. Goucher, 2010), and a 32-bit computer called
              &ldquo;323&rdquo; with its own assembler (2024).
            </p>
          </div>
          <div className="mt-12 grid max-w-4xl gap-px border border-white/20 bg-white/20 sm:grid-cols-3">
            {[
              {
                title: 'Life in Life',
                text: 'The OTCA metapixel, built in 2006, is a 2048×2048 block that behaves like one cell. Tile the grid with them and Life runs inside Life.',
              },
              {
                title: 'Self-copying ships',
                text: 'Gemini (2010) carries instructions on a tape of gliders, builds a copy of itself, then deletes the original, so the whole thing travels.',
              },
              {
                title: 'Universal constructor',
                text: 'Patterns exist that can build any glider-constructible pattern from a description, just as von Neumann imagined in the 1940s.',
              },
            ].map((c) => (
              <div key={c.title} className="p-6" style={{ background: INK }}>
                <h3 className="text-xl font-medium tracking-[-0.03em]">{c.title}</h3>
                <p className="mt-2 text-sm text-white/70">{c.text}</p>
              </div>
            ))}
          </div>
        </div>
      </Split>

      <Split label="03 Undecidability" className="border-t border-white/10">
        <div id="undecidable" className="scroll-mt-28">
          <Display className="max-w-4xl">Some questions have no answer.</Display>
          <div className="mt-8 grid max-w-4xl gap-6 text-[15px] leading-relaxed text-white/80 md:grid-cols-2">
            <p>
              Because Life can run any program, asking &ldquo;will this pattern ever die out?&rdquo;
              is as hard as asking &ldquo;will this program ever stop?&rdquo;. Alan Turing proved in
              1936 that no method can answer that for every program, so no method can answer it for
              every Life pattern either.
            </p>
            <p>
              The same goes for &ldquo;will it ever grow past this size?&rdquo; or &ldquo;will it
              ever produce a glider?&rdquo;. The rules are completely known and completely
              deterministic, yet the only general way to learn the future is to run it.
            </p>
          </div>
        </div>
      </Split>

      <Split label="04 Gardens of Eden" className="border-t border-white/10">
        <div id="eden" className="scroll-mt-28">
          <Display className="max-w-4xl">Patterns with no past.</Display>
          <div className="mt-8 grid max-w-4xl gap-6 text-[15px] leading-relaxed text-white/80 md:grid-cols-2">
            <p>
              Different patterns can turn into the same next generation. Edward Moore (1962) and
              John Myhill (1963) proved that whenever that happens, some patterns can never be
              reached at all. These are Gardens of Eden: they can only exist as a starting point.
            </p>
            <p>
              Roger Banks found the first one for Life in 1971, a pattern 9 cells by 33. In 2016
              Steven Eker found the smallest known: 57 live cells in an 8 by 12 box. In 2023 it was
              shown that none can be only 4 cells high.
            </p>
          </div>
        </div>
      </Split>

      <Split label="05 Every period" className="border-t border-white/10">
        <div id="periods" className="scroll-mt-28">
          <Display className="max-w-4xl">Fifty-three years to fill the gaps.</Display>
          <div className="mt-8 grid max-w-4xl gap-6 text-[15px] leading-relaxed text-white/80 md:grid-cols-2">
            <p>
              In 1970 only oscillators of periods 1, 2, 3, 4, 8, 15 and a few more were known. In
              1996 David Buckingham showed how to build every period from 61 up, using signals that
              loop around a track. The Snark reflector of 2013 brought that down to 43.
            </p>
            <p>
              The small periods had to be found one by one. Period 23 arrived in 2019. In 2023
              Mitchell Riley found period 19 and Nico Brown found period 41, the last two missing. A
              paper that December proved it: Life is <strong>omniperiodic</strong>. Every period
              exists.
            </p>
          </div>
        </div>
      </Split>

      <Split label="06 Glider synthesis" className="border-t border-white/10">
        <div id="synthesis" className="scroll-mt-28">
          <Display className="max-w-4xl">Build anything by crashing gliders.</Display>
          <div className="mt-8 grid max-w-4xl gap-6 text-[15px] leading-relaxed text-white/80 md:grid-cols-2">
            <p>
              Two gliders that collide can make a block, a blinker, a beehive or nothing at all,
              depending on how they meet. Line up more gliders and you can build almost anything,
              including spaceships and guns. This is glider synthesis, and it is how big machines
              are assembled.
            </p>
            <p>
              In 2022 a team showed that if a pattern can be built by gliders at all, 15 gliders are
              enough. The same year, Ilkka Törmä and Ville Salo found still lifes that no collision
              can ever build. In December 2025 every one of the 1,646,147 still lifes with 23 cells
              got its own recipe.
            </p>
          </div>
        </div>
      </Split>

      <Split label="07 Soups and ash" className="border-t border-white/10">
        <div id="soups" className="scroll-mt-28">
          <Display className="max-w-4xl">What chaos leaves behind.</Display>
          <div className="mt-8 grid max-w-4xl gap-6 text-[15px] leading-relaxed text-white/80 md:grid-cols-2">
            <p>
              Fill a square at random and press play. After a burst of activity the pattern settles
              into ash: scattered still lifes, blinkers and a few gliders heading off for good. The
              block, the blinker and the beehive are by far the most common.
            </p>
            <p>
              Since 2015, volunteers have run enormous numbers of soups through Catagolue, a shared
              census of every object that appears. It is a natural history of Life, and it keeps
              turning up rare oscillators and spaceships nobody designed.
            </p>
          </div>
          <div className="mt-12 max-w-4xl border border-white/20">
            <LiveGrid
              density={0.4}
              cols={96}
              rows={40}
              speed={20}
              reseedOnSettle
              wrap
              background={INK}
              className="aspect-[12/5] w-full"
              label="A random soup settling into ash, then starting over"
            />
          </div>
        </div>
      </Split>

      <Split label="08 Growth" className="border-t border-white/10">
        <div id="growth" className="scroll-mt-28">
          <Display className="max-w-4xl">How fast can a pattern grow?</Display>
          <div className="mt-8 grid max-w-4xl gap-6 text-[15px] leading-relaxed text-white/80 md:grid-cols-2">
            <p>
              A gun adds a glider every period, so its population grows in a straight line. A
              breeder, first found in 1971, makes new guns as it travels, so its population grows
              with the square of time.
            </p>
            <p>
              The fastest of all is a spacefiller, which covers empty space with a dense, stable
              pattern at the highest rate the rules allow. In 2023 one was built from gliders for
              the first time. At the other end, the smallest patterns that grow forever have just 10
              cells.
            </p>
          </div>
        </div>
      </Split>

      <CtaBox
        signedIn={signedIn}
        title="Test the theory yourself."
        text="Run a soup to ash, time a spaceship, or hunt for a new oscillator in the simulator."
      />
    </>
  )
}
