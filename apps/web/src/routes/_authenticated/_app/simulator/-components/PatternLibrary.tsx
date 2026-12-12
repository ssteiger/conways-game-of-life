import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Tabs,
  TabsList,
  TabsTrigger,
  Textarea,
  cn,
} from '@conways-game-of-life/ui'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { SaveIcon, SearchIcon, Trash2Icon } from 'lucide-react'
import * as React from 'react'
import { toast } from 'sonner'

import { BUILTIN_PATTERNS } from './builtinPatterns'
import type { LifeSession, SessionSnapshot } from './lifeSession'
import {
  PATTERN_KINDS,
  type PatternRow,
  createPattern,
  deletePattern,
  listPatterns,
  updatePattern,
} from './patternsApi'

const QUERY_KEY = ['patterns'] as const

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** The built-in list, shaped like database rows, for when the database can't be reached. */
const FALLBACK: PatternRow[] = BUILTIN_PATTERNS.map((p) => ({
  id: `builtin:${p.id}`,
  slug: p.id,
  mine: false,
  name: p.name,
  description: p.description,
  kind: p.kind,
  rle: p.rle,
  rule: 'B3/S23',
  width: 0,
  height: 0,
  population: 0,
  updated_at: '',
}))

/** A small picture of a pattern, drawn from its RLE. */
function PatternThumb({ session, rle }: { session: LifeSession; rle: string }) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  React.useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const size = 36
    const dpr = window.devicePixelRatio || 1
    canvas.width = size * dpr
    canvas.height = size * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, size, size)
    let parsed: ReturnType<LifeSession['parse']>
    try {
      parsed = session.parse(rle)
    } catch {
      return
    }
    const w = Math.max(1, parsed.width)
    const h = Math.max(1, parsed.height)
    const cell = Math.min((size - 4) / w, (size - 4) / h, 6)
    const ox = (size - w * cell) / 2
    const oy = (size - h * cell) / 2
    ctx.fillStyle = getComputedStyle(canvas).color
    const gap = cell >= 3 ? 0.5 : 0
    for (let i = 0; i < parsed.cells.length; i += 2) {
      const x = parsed.cells[i] ?? 0
      const y = parsed.cells[i + 1] ?? 0
      ctx.fillRect(
        ox + x * cell,
        oy + y * cell,
        Math.max(0.6, cell - gap),
        Math.max(0.6, cell - gap),
      )
    }
  }, [session, rle])
  return (
    <canvas
      ref={ref}
      aria-hidden
      className="size-9 shrink-0 rounded-none border bg-background text-foreground"
      style={{ width: 36, height: 36 }}
    />
  )
}

interface SaveProps {
  onOpenChange: (open: boolean) => void
  session: LifeSession
  snap: SessionSnapshot
  /** The user's own pattern currently on the grid, which can be overwritten. */
  current: PatternRow | undefined
}

function SaveDialog({ open, ...props }: SaveProps & { open: boolean }) {
  return (
    <Dialog open={open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <SaveForm {...props} />
      </DialogContent>
    </Dialog>
  )
}

function SaveForm({ onOpenChange, session, snap, current }: SaveProps) {
  const queryClient = useQueryClient()
  // Radix unmounts the content while closed, so these start fresh on every open.
  const [name, setName] = React.useState(
    () => current?.name ?? (snap.patternName ? `${snap.patternName} (copy)` : ''),
  )
  const [description, setDescription] = React.useState(() => current?.description ?? '')
  const [kind, setKind] = React.useState<string>(() => current?.kind ?? 'Other')
  const [overwrite, setOverwrite] = React.useState(() => Boolean(current))

  const save = useMutation({
    mutationFn: async () => {
      const grid = session.describeGrid(name.trim())
      const input = { name, description, kind, ...grid }
      return overwrite && current
        ? updatePattern({ data: { ...input, id: current.id } })
        : createPattern({ data: input })
    },
    onSuccess: async (row) => {
      session.markSaved(row.id, row.name)
      toast.success(overwrite && current ? `Saved changes to ${row.name}` : `Saved ${row.name}`)
      onOpenChange(false)
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY })
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  return (
    <>
      <DialogHeader>
        <DialogTitle>Save pattern</DialogTitle>
        <DialogDescription>
          Saves the live cells on the grid ({snap.population.toLocaleString()} cells, rule{' '}
          {snap.rule}) to your patterns.
        </DialogDescription>
      </DialogHeader>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate()
        }}
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="pattern-name">Name</Label>
          <Input
            id="pattern-name"
            value={name}
            maxLength={120}
            onChange={(e) => setName(e.target.value)}
            placeholder="My glider collision"
            autoFocus
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="pattern-kind">Kind</Label>
          <Select value={kind} onValueChange={setKind}>
            <SelectTrigger id="pattern-kind" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PATTERN_KINDS.map((k) => (
                <SelectItem key={k} value={k}>
                  {k}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="pattern-description">Notes</Label>
          <Textarea
            id="pattern-description"
            value={description}
            rows={3}
            maxLength={2000}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What it does, where you found it"
          />
        </div>
        {current ? (
          <div className="flex items-center gap-2">
            <Checkbox
              id="pattern-overwrite"
              checked={overwrite}
              onCheckedChange={(v) => setOverwrite(v === true)}
            />
            <Label htmlFor="pattern-overwrite" className="font-normal">
              Replace “{current.name}” instead of saving a new pattern
            </Label>
          </div>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={!name.trim() || snap.population === 0 || save.isPending}>
            {save.isPending ? 'Saving…' : overwrite && current ? 'Save changes' : 'Save pattern'}
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}

export function PatternLibrary({
  session,
  snap,
  onLoad,
}: {
  session: LifeSession
  snap: SessionSnapshot
  onLoad: (pattern: PatternRow) => void
}) {
  const queryClient = useQueryClient()
  const { data, isLoading, error } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => listPatterns(),
    staleTime: 60_000,
  })
  const [tab, setTab] = React.useState<'library' | 'mine'>('library')
  const [search, setSearch] = React.useState('')
  const [saveOpen, setSaveOpen] = React.useState(false)
  const [toDelete, setToDelete] = React.useState<PatternRow | null>(null)

  const offline = Boolean(error)
  const rows = data ?? (offline ? FALLBACK : [])
  const library = rows.filter((p) => !p.mine)
  const mine = rows.filter((p) => p.mine)
  const current = mine.find((p) => p.id === snap.patternId)

  const q = search.trim().toLowerCase()
  const visible = (tab === 'library' ? library : mine).filter(
    (p) =>
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.kind.toLowerCase().includes(q) ||
      (p.description ?? '').toLowerCase().includes(q),
  )
  const groups = PATTERN_KINDS.map((kind) => ({
    kind,
    items: visible.filter(
      (p) => (PATTERN_KINDS.includes(p.kind as never) ? p.kind : 'Other') === kind,
    ),
  })).filter((g) => g.items.length)

  const remove = useMutation({
    mutationFn: (id: string) => deletePattern({ data: { id } }),
    onSuccess: async (_res, id) => {
      toast.success('Pattern deleted')
      if (snap.patternId === id) session.detachPattern()
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY })
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium">Patterns</h2>
        <Button
          size="sm"
          onClick={() => setSaveOpen(true)}
          disabled={snap.population === 0 || offline}
          title={offline ? 'Saving needs the database' : undefined}
        >
          <SaveIcon />
          Save grid
        </Button>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as 'library' | 'mine')}>
        <TabsList className="w-full">
          <TabsTrigger value="library">Library ({library.length})</TabsTrigger>
          <TabsTrigger value="mine">Mine ({mine.length})</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search patterns"
          aria-label="Search patterns"
          className="h-8 pl-8"
        />
      </div>

      {offline ? (
        <p className="text-xs text-muted-foreground">
          The pattern database could not be reached ({errorMessage(error)}), so only the built-in
          patterns are shown and saving is off.
        </p>
      ) : null}

      <div className="-mx-2 min-h-0 flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex flex-col gap-2 px-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        ) : !groups.length ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            {q
              ? 'Nothing matches that search.'
              : tab === 'mine'
                ? 'Nothing saved yet. Draw something and press Save grid.'
                : 'The library is empty. Run the database migrations to seed it.'}
          </p>
        ) : (
          groups.map((group) => (
            <div key={group.kind} className="mb-2">
              <div className="px-2 pb-1 text-xs text-muted-foreground">{group.kind}</div>
              <ul>
                {group.items.map((p) => {
                  const active = p.id === snap.patternId
                  return (
                    <li key={p.id} className="group relative">
                      <button
                        type="button"
                        onClick={() => onLoad(p)}
                        title={p.description ?? undefined}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left hover:bg-muted',
                          active && 'bg-muted',
                        )}
                        aria-current={active ? 'true' : undefined}
                      >
                        <PatternThumb session={session} rle={p.rle} />
                        <span className="min-w-0 flex-1">
                          <span
                            className={cn(
                              'block truncate text-sm',
                              active && 'font-medium text-brand',
                            )}
                          >
                            {p.name}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground tabular-nums">
                            {p.population
                              ? `${p.width}×${p.height} · ${p.population.toLocaleString()} cells`
                              : p.kind}
                            {p.rule !== 'B3/S23' ? ` · ${p.rule}` : ''}
                          </span>
                        </span>
                      </button>
                      {p.mine ? (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="absolute top-1/2 right-1 size-7 -translate-y-1/2 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                          aria-label={`Delete ${p.name}`}
                          onClick={() => setToDelete(p)}
                        >
                          <Trash2Icon className="size-3.5" />
                        </Button>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            </div>
          ))
        )}
      </div>

      <SaveDialog
        open={saveOpen}
        onOpenChange={setSaveOpen}
        session={session}
        snap={snap}
        current={current}
      />

      <AlertDialog open={Boolean(toDelete)} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{toDelete?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes it from your patterns for good. The grid is not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (toDelete) remove.mutate(toDelete.id)
                setToDelete(null)
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
