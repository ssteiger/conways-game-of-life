import { createFileRoute, getRouteApi } from '@tanstack/react-router'

import { FAQ } from '../-site/content'
import { Container, CtaBox, FaqGrid, PageHero } from '../-site/ui'

export const Route = createFileRoute('/_site/faq')({
  head: () => ({
    meta: [
      { title: 'Game of Life: frequently asked questions' },
      {
        name: 'description',
        content: 'Answers about the Game of Life, the app, accounts, rules and patterns.',
      },
    ],
  }),
  component: FaqPage,
})

const site = getRouteApi('/_site')

function FaqPage() {
  const { signedIn } = site.useLoaderData()
  return (
    <>
      <PageHero label="Frequently asked questions" title="Questions, answered." />
      <section className="pb-8">
        <Container>
          <FaqGrid
            defaultOpen={0}
            items={FAQ.map((item) => ({ q: item.q, a: item.a.map((p) => <p key={p}>{p}</p>) }))}
          />
        </Container>
      </section>
      <CtaBox
        signedIn={signedIn}
        title="The best answer is to try it."
        text="Pick a pattern, press play, and see for yourself."
      />
    </>
  )
}
