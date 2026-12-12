import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  cn,
} from '@conways-game-of-life/ui'

import type { PatternRow } from '~/routes/_authenticated/_app/simulator/-components/patternsApi'

/** Picks one pattern from the library or the user's own. */
export function PatternPicker({
  rows,
  value,
  onChange,
  extra,
  className,
  id,
}: {
  rows: PatternRow[]
  value: string | undefined
  onChange: (id: string) => void
  /** Choices shown above the patterns, like "Random soup" or "Pasted RLE". */
  extra?: { value: string; label: string }[]
  className?: string
  id?: string
}) {
  const library = rows.filter((p) => !p.mine)
  const mine = rows.filter((p) => p.mine)
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className={cn('w-64', className)} aria-label="Pattern">
        <SelectValue placeholder="Choose a pattern" />
      </SelectTrigger>
      <SelectContent>
        {extra?.length ? (
          <>
            <SelectGroup>
              {extra.map((e) => (
                <SelectItem key={e.value} value={e.value}>
                  {e.label}
                </SelectItem>
              ))}
            </SelectGroup>
            <SelectSeparator />
          </>
        ) : null}
        {mine.length ? (
          <>
            <SelectGroup>
              <SelectLabel>My patterns</SelectLabel>
              {mine.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectGroup>
            <SelectSeparator />
          </>
        ) : null}
        <SelectGroup>
          <SelectLabel>Library</SelectLabel>
          {library.map((p) => (
            <SelectItem key={p.id} value={p.id}>
              {p.name} <span className="text-xs text-muted-foreground">{p.kind}</span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
