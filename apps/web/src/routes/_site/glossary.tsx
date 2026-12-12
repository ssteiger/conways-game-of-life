import { createFileRoute, getRouteApi } from '@tanstack/react-router'

import { GLOSSARY } from '../-site/glossary'
import { Container, CtaBox, Label, PageHero } from '../-site/ui'

export const Route = createFileRoute('/_site/glossary')({
  head: () => ({
    meta: [
      { title: 'Game of Life glossary: from ash to twins' },
      {
        name: 'description',
        content:
          'The words Game of Life enthusiasts use, explained in plain language: gliders, guns, puffers, methuselahs, Gardens of Eden, Hashlife, RLE and more.',
      },
    ],
  }),
  component: GlossaryPage,
})

const site = getRouteApi('/_site')

const TERMS = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term, 'en'))

/** The terms grouped under their first letter, in alphabetical order. */
const GROUPS = TERMS.reduce<{ letter: string; terms: typeof TERMS }[]>((groups, t) => {
  const letter = t.term[0].toUpperCase()
  const last = groups.at(-1)
  if (last?.letter === letter) last.terms.push(t)
  else groups.push({ letter, terms: [t] })
  return groups
}, [])

function slug(term: string): string {
  return term
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function GlossaryPage() {
  const { signedIn } = site.useLoaderData()
  return (
    <>
      <PageHero
        label="Glossary"
        title="Speak fluent Life."
        aside={
          <p>
            Half a century of discoveries has given Life its own vocabulary. Here are {TERMS.length}{' '}
            words you will meet in the app, on LifeWiki and in the forums, each in a sentence or
            two.
          </p>
        }
      >
        <nav
          aria-label="Letters"
          className="mt-16 flex flex-wrap border-t border-l border-white/20"
        >
          {GROUPS.map((g) => (
            <a
              key={g.letter}
              href={`#letter-${g.letter}`}
              className="flex size-14 items-center justify-center border-r border-b border-white/20 text-xl font-medium tracking-tight hover:bg-white hover:text-black"
            >
              {g.letter}
            </a>
          ))}
        </nav>
      </PageHero>

      {GROUPS.map((g) => (
        <section
          key={g.letter}
          id={`letter-${g.letter}`}
          className="scroll-mt-20 border-t border-white/10 py-14"
        >
          <Container className="grid gap-8 md:grid-cols-[1fr_3fr]">
            <div>
              <Label>Letter</Label>
              <p className="mt-4 text-[clamp(4rem,8vw,7rem)] leading-none font-medium tracking-[-0.06em]">
                {g.letter}
              </p>
            </div>
            <dl className="grid border-t border-l border-white/20 sm:grid-cols-2">
              {g.terms.map((t) => (
                <div
                  key={t.term}
                  id={slug(t.term)}
                  className="scroll-mt-24 border-r border-b border-white/20 p-6"
                >
                  <dt className="text-2xl font-medium tracking-[-0.035em]">{t.term}</dt>
                  <dd className="mt-2 text-[15px] leading-relaxed text-white/75">{t.text}</dd>
                </div>
              ))}
            </dl>
          </Container>
        </section>
      ))}

      <CtaBox
        signedIn={signedIn}
        title="Now see them in action."
        text="Gliders, guns, eaters and methuselahs are all waiting in the app’s pattern library."
      />
    </>
  )
}
