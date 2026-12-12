import { cn } from '@conways-game-of-life/ui'
import { Link } from '@tanstack/react-router'
import { ChevronRight, Plus, X } from 'lucide-react'
import * as React from 'react'

/*
 * Building blocks for the public website: a black page, oversized tight
 * grotesk headlines, small uppercase labels with square bullets, thin rules
 * and numbered rows. Colours are fixed (not the app theme) so the site looks
 * the same whatever theme the visitor picked inside the app.
 */

export const INK = 'oklch(0.165 0 0)'

export function Container({
  children,
  className,
}: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('mx-auto w-full max-w-[1440px] px-6 sm:px-8', className)}>{children}</div>
  )
}

/** Small uppercase label with a square bullet. */
export function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        'flex items-center gap-2.5 text-xs font-semibold tracking-wide uppercase',
        className,
      )}
    >
      <span aria-hidden className="size-2 shrink-0 bg-current" />
      {children}
    </p>
  )
}

/** Oversized, tightly tracked headline. */
export function Display({
  as: Tag = 'h2',
  children,
  className,
}: {
  as?: 'h1' | 'h2' | 'h3'
  children: React.ReactNode
  className?: string
}) {
  return (
    <Tag
      // Line height stays inline: a text-[size] class passed in would otherwise override it.
      style={{ lineHeight: 0.95 }}
      className={cn(
        'text-[clamp(2.5rem,6.2vw,5.75rem)] font-medium tracking-[-0.055em] text-balance',
        className,
      )}
    >
      {children}
    </Tag>
  )
}

/** A page's opening block: label, big headline, and a short paragraph on the right. */
export function PageHero({
  label,
  title,
  aside,
  children,
}: {
  label: string
  title: React.ReactNode
  aside?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <section className="pt-16 pb-20 sm:pt-24">
      <Container>
        <Label>{label}</Label>
        <div className="mt-8 grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <Display as="h1">{title}</Display>
          {aside && (
            <div className="max-w-sm text-[15px] leading-snug text-white/80 lg:justify-self-end">
              {aside}
            </div>
          )}
        </div>
        {children}
      </Container>
    </section>
  )
}

/** A big number with a caption under it. */
export function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="border-t border-white/20 pt-6 pb-10">
      <div className="text-[clamp(3rem,6vw,5.5rem)] leading-none font-medium tracking-[-0.06em] tabular-nums">
        {value}
      </div>
      <div className="mt-3 text-sm text-white/80">{label}</div>
    </div>
  )
}

/** The boxed call to action with a chevron cell. */
export function CtaButton({
  to,
  children,
  className,
  inverted = false,
}: {
  to: '/auth/register' | '/auth/login' | '/simulator'
  children: React.ReactNode
  className?: string
  inverted?: boolean
}) {
  return (
    <Link
      to={to}
      className={cn(
        'group inline-flex h-11 items-stretch border text-xs font-semibold tracking-wide uppercase outline-offset-4',
        inverted ? 'border-black bg-black text-white' : 'border-white bg-white text-black',
        className,
      )}
    >
      <span className="flex items-center px-6">{children}</span>
      <span
        className={cn(
          'flex w-11 items-center justify-center border-l transition-colors',
          inverted
            ? 'border-white/25 group-hover:bg-white group-hover:text-black'
            : 'border-black/15 bg-black/5 group-hover:bg-black group-hover:text-white',
        )}
      >
        <ChevronRight className="size-4" aria-hidden />
      </span>
    </Link>
  )
}

/** Header row for a numbered list: a label on the left and column captions. */
export function ListHeader({ label, left, right }: { label: string; left: string; right: string }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-end gap-6 border-b border-white/20 pb-5 md:grid-cols-[1fr_3fr_auto]">
      <Label className="hidden md:flex">{label}</Label>
      <span className="text-xl tracking-tight">({left})</span>
      <span className="text-xl tracking-tight">({right})</span>
    </div>
  )
}

/** One numbered row: `_001`, a large title, and a count pill. */
export function NumberedRow({
  index,
  title,
  count,
  detail,
  to,
}: {
  index: number
  title: string
  count?: React.ReactNode
  detail?: React.ReactNode
  to?: string
}) {
  const inner = (
    <>
      <span className="self-end pb-3 font-mono text-xs text-white/70">
        _{String(index).padStart(3, '0')}
      </span>
      <div className="min-w-0 border-b border-white/20 py-5">
        <div className="flex items-center justify-between gap-6">
          <span className="text-[clamp(2.25rem,5vw,4.5rem)] leading-none font-medium tracking-[-0.055em] transition-transform group-hover:translate-x-2">
            {title}
          </span>
          {count !== undefined && (
            <span className="rounded-full bg-white px-3 py-0.5 text-lg font-medium tracking-tight text-black tabular-nums">
              {count}
            </span>
          )}
        </div>
        {detail && <p className="mt-3 max-w-2xl text-sm text-white/70">{detail}</p>}
      </div>
    </>
  )
  const className = 'group grid grid-cols-[3.5rem_1fr] gap-4 md:grid-cols-[1fr_3fr]'
  return to ? (
    <a href={to} className={className}>
      {inner}
    </a>
  ) : (
    <div className={className}>{inner}</div>
  )
}

export interface FaqItem {
  q: string
  a: React.ReactNode
}

/**
 * Questions as a grid of square cells. The open one turns white. One open at
 * a time, like a set of tabs, so the grid keeps its shape.
 */
export function FaqGrid({
  items,
  defaultOpen = null,
}: { items: FaqItem[]; defaultOpen?: number | null }) {
  const [open, setOpen] = React.useState<number | null>(defaultOpen)
  const id = React.useId()
  return (
    <div className="grid border-t border-l border-white/20 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item, i) => {
        const isOpen = open === i
        return (
          <div
            key={item.q}
            className={cn(
              'flex min-h-56 flex-col border-r border-b border-white/20 transition-colors',
              isOpen && 'bg-white text-black',
            )}
          >
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${id}-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-start justify-between gap-6 p-7 text-left text-2xl leading-tight font-medium tracking-[-0.035em]"
              >
                <span>{item.q}</span>
                {isOpen ? (
                  <X className="mt-1 size-6 shrink-0" aria-hidden />
                ) : (
                  <Plus className="mt-1 size-6 shrink-0" aria-hidden />
                )}
              </button>
            </h3>
            <div
              id={`${id}-${i}`}
              hidden={!isOpen}
              className="space-y-3 px-7 pb-8 text-[15px] leading-relaxed"
            >
              {item.a}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** A full-width boxed call to action used at the bottom of every page. */
export function CtaBox({
  signedIn,
  title,
  text,
}: { signedIn: boolean; title: string; text: string }) {
  return (
    <section className="py-24">
      <Container>
        <div className="grid gap-10 border border-white/20 p-8 sm:p-12 lg:grid-cols-[2fr_1fr] lg:items-end">
          <div>
            <Label>Start exploring</Label>
            <Display className="mt-6">{title}</Display>
          </div>
          <div className="space-y-6 lg:justify-self-end">
            <p className="max-w-sm text-[15px] text-white/80">{text}</p>
            {signedIn ? (
              <CtaButton to="/simulator">Open the simulator</CtaButton>
            ) : (
              <CtaButton to="/auth/register">Create a free account</CtaButton>
            )}
          </div>
        </div>
      </Container>
    </section>
  )
}

/** A thin section with a label column on the left and content on the right. */
export function Split({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn('py-20', className)}>
      <Container className="grid gap-8 md:grid-cols-[1fr_3fr]">
        <Label className="self-start md:pt-3">{label}</Label>
        <div>{children}</div>
      </Container>
    </section>
  )
}
