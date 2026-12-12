import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import { Menu, X } from 'lucide-react'
import * as React from 'react'

import { Container, CtaButton, INK } from './-site/ui'

/** The public website: every page under it shares this header and footer. */
export const Route = createFileRoute('/_site')({
  loader: ({ context }) => ({ signedIn: Boolean(context.user) }),
  component: SiteLayout,
})

const NAV = [
  { to: '/rules', label: 'The rules' },
  { to: '/patterns', label: 'Patterns' },
  { to: '/history', label: 'History' },
  { to: '/science', label: 'Science' },
  { to: '/glossary', label: 'Glossary' },
  { to: '/features', label: 'The app' },
] as const

function SiteLayout() {
  const { signedIn } = Route.useLoaderData()
  return (
    <div
      className="min-h-screen text-white antialiased"
      style={{ background: INK, colorScheme: 'dark' }}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-white focus:px-3 focus:py-2 focus:text-black"
      >
        Skip to content
      </a>
      <SiteHeader signedIn={signedIn} />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  )
}

function Wordmark() {
  return (
    <Link to="/" className="flex items-center gap-2.5 text-lg font-semibold tracking-[-0.04em]">
      <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
        <title>Glider</title>
        <rect x="9" y="2" width="6" height="6" />
        <rect x="16" y="9" width="6" height="6" />
        <rect x="2" y="16" width="6" height="6" />
        <rect x="9" y="16" width="6" height="6" />
        <rect x="16" y="16" width="6" height="6" />
      </svg>
      Game of Life
    </Link>
  )
}

const navLink =
  'text-xs font-semibold tracking-wide uppercase text-white/85 hover:text-white data-[status=active]:text-white data-[status=active]:underline underline-offset-8'

function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = React.useState(false)
  return (
    <header
      className="sticky top-0 z-40 border-b border-white/10 backdrop-blur"
      style={{ background: 'oklch(0.165 0 0 / 0.85)' }}
    >
      <Container className="flex h-[72px] items-center gap-10">
        <Wordmark />
        <nav aria-label="Main" className="hidden flex-1 items-center gap-8 lg:flex">
          {NAV.map((item) => (
            <Link key={item.to} to={item.to} className={navLink}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-8 lg:flex">
          <Link to="/faq" className={navLink}>
            FAQ
          </Link>
          {!signedIn && (
            <Link to="/auth/login" className={navLink}>
              Sign in
            </Link>
          )}
          {signedIn ? (
            <CtaButton to="/simulator">Open the simulator</CtaButton>
          ) : (
            <CtaButton to="/auth/register">Get started</CtaButton>
          )}
        </div>
        <button
          type="button"
          className="ml-auto flex size-11 items-center justify-center border border-white/25 lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </Container>
      {open && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-white/10 lg:hidden">
          <Container className="flex flex-col py-4">
            {[...NAV, { to: '/faq', label: 'FAQ' } as const].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="border-b border-white/10 py-4 text-3xl font-medium tracking-[-0.05em]"
              >
                {item.label}
              </Link>
            ))}
            <div className="flex flex-wrap items-center gap-6 pt-6">
              {signedIn ? (
                <CtaButton to="/simulator">Open the simulator</CtaButton>
              ) : (
                <>
                  <CtaButton to="/auth/register">Get started</CtaButton>
                  <Link to="/auth/login" className={navLink}>
                    Sign in
                  </Link>
                </>
              )}
            </div>
          </Container>
        </nav>
      )}
    </header>
  )
}

function SiteFooter() {
  const columns = [
    {
      title: 'Learn',
      links: [
        { to: '/rules', label: 'The rules' },
        { to: '/patterns', label: 'Patterns' },
        { to: '/history', label: 'History' },
        { to: '/science', label: 'Science' },
        { to: '/glossary', label: 'Glossary' },
        { to: '/faq', label: 'FAQ' },
      ],
    },
    {
      title: 'The app',
      links: [
        { to: '/features', label: 'Features' },
        { to: '/simulator', label: 'Simulator' },
        { to: '/auth/register', label: 'Create account' },
        { to: '/auth/login', label: 'Sign in' },
      ],
    },
  ] as const
  return (
    <footer className="border-t border-white/15">
      <Container className="grid gap-12 py-16 md:grid-cols-[2fr_1fr_1fr]">
        <div className="space-y-5">
          <Wordmark />
          <p className="max-w-sm text-sm text-white/70">
            A simulator and pattern notebook for John Conway&rsquo;s Game of Life. The engine is
            Rust compiled to WebAssembly and runs in your browser.
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <p className="flex items-center gap-2.5 text-xs font-semibold tracking-wide text-white/60 uppercase">
              <span aria-hidden className="size-2 bg-current" />
              {col.title}
            </p>
            <ul className="mt-5 space-y-3">
              {col.links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-sm hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Container>
      <Container className="overflow-hidden">
        <p
          aria-hidden
          className="-mb-[0.18em] text-[clamp(4rem,17vw,16rem)] leading-none font-medium tracking-[-0.07em] whitespace-nowrap text-white/[0.07] select-none"
        >
          Game of Life
        </p>
      </Container>
      <Container className="flex flex-col justify-between gap-3 border-t border-white/10 py-6 text-xs text-white/55 sm:flex-row">
        <p>Named after John Conway&rsquo;s 1970 cellular automaton.</p>
        <p className="flex gap-6">
          <a href="/terms" className="hover:text-white">
            Terms
          </a>
          <a href="/privacy" className="hover:text-white">
            Privacy
          </a>
        </p>
      </Container>
    </footer>
  )
}
