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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Textarea,
} from '@conways-game-of-life/ui'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { formatDistanceToNow } from 'date-fns'
import {
  CopyIcon,
  DownloadIcon,
  EllipsisIcon,
  ImageIcon,
  LinkIcon,
  PencilIcon,
  PlayIcon,
  SearchIcon,
  Trash2Icon,
} from 'lucide-react'
import * as React from 'react'
import { toast } from 'sonner'

import { EmptyState, PageHeader } from '~/lib/components/PageChrome'
import {
  downloadBlob,
  downloadText,
  fileSlug,
  setPendingPattern,
  shareLink,
} from '~/lib/life/handoff'
import {
  PATTERNS_QUERY_KEY,
  PatternThumb,
  errorMessage,
  patternPng,
  useEngine,
  usePatterns,
} from '~/lib/life/patterns'

import {
  PATTERN_KINDS,
  type PatternRow,
  createPattern,
  deletePattern,
  updatePattern,
} from '../simulator/-components/patternsApi'

const SORTS = {
  recent: {
    label: 'Recently changed',
    fn: (a: PatternRow, b: PatternRow) => b.updated_at.localeCompare(a.updated_at),
  },
  name: { label: 'Name', fn: (a: PatternRow, b: PatternRow) => a.name.localeCompare(b.name) },
  population: {
    label: 'Most cells',
    fn: (a: PatternRow, b: PatternRow) => b.population - a.population,
  },
} as const
type SortKey = keyof typeof SORTS

function EditDialog({
  pattern,
  onOpenChange,
}: {
  pattern: PatternRow | null
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={Boolean(pattern)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {pattern ? <EditForm pattern={pattern} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function EditForm({ pattern, onDone }: { pattern: PatternRow; onDone: () => void }) {
  const queryClient = useQueryClient()
  const [name, setName] = React.useState(pattern.name)
  const [description, setDescription] = React.useState(pattern.description ?? '')
  const [kind, setKind] = React.useState(pattern.kind)
  const save = useMutation({
    mutationFn: () =>
      updatePattern({
        data: {
          id: pattern.id,
          name,
          description,
          kind,
          rle: pattern.rle,
          rule: pattern.rule,
          width: pattern.width,
          height: pattern.height,
          population: pattern.population,
        },
      }),
    onSuccess: async (row) => {
      toast.success(`Saved ${row.name}`)
      onDone()
      await queryClient.invalidateQueries({ queryKey: PATTERNS_QUERY_KEY })
    },
    onError: (e) => toast.error(errorMessage(e)),
  })
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate()
      }}
    >
      <DialogHeader>
        <DialogTitle>Edit details</DialogTitle>
        <DialogDescription>
          Changes the name, kind and notes. To change the cells, open it in the simulator and save
          over it.
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-2">
        <Label htmlFor="edit-name">Name</Label>
        <Input
          id="edit-name"
          value={name}
          maxLength={120}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="edit-kind">Kind</Label>
        <Select value={kind} onValueChange={setKind}>
          <SelectTrigger id="edit-kind" className="w-full">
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
        <Label htmlFor="edit-notes">Notes</Label>
        <Textarea
          id="edit-notes"
          value={description}
          rows={3}
          maxLength={2000}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={!name.trim() || save.isPending}>
          {save.isPending ? 'Saving…' : 'Save'}
        </Button>
      </DialogFooter>
    </form>
  )
}

function MyPatternsPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { engine } = useEngine()
  const { mine, isLoading, offline, error } = usePatterns()
  const [search, setSearch] = React.useState('')
  const [sort, setSort] = React.useState<SortKey>('recent')
  const [editing, setEditing] = React.useState<PatternRow | null>(null)
  const [toDelete, setToDelete] = React.useState<PatternRow | null>(null)

  const q = search.trim().toLowerCase()
  const visible = mine
    .filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.kind.toLowerCase().includes(q) ||
        (p.description ?? '').toLowerCase().includes(q),
    )
    .sort(SORTS[sort].fn)

  const invalidate = () => queryClient.invalidateQueries({ queryKey: PATTERNS_QUERY_KEY })

  const duplicate = useMutation({
    mutationFn: (p: PatternRow) =>
      createPattern({
        data: {
          name: `${p.name} (copy)`.slice(0, 120),
          description: p.description,
          kind: p.kind,
          rle: p.rle,
          rule: p.rule,
          width: p.width,
          height: p.height,
          population: p.population,
        },
      }),
    onSuccess: async (row) => {
      toast.success(`Made ${row.name}`)
      await invalidate()
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const remove = useMutation({
    mutationFn: (id: string) => deletePattern({ data: { id } }),
    onSuccess: async () => {
      toast.success('Pattern deleted')
      await invalidate()
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const open = (p: PatternRow) => {
    setPendingPattern({ rle: p.rle, id: p.id, name: p.name, rule: p.rule })
    void navigate({ to: '/simulator' })
  }

  const copyLink = async (p: PatternRow) => {
    try {
      await navigator.clipboard.writeText(shareLink(p.rle))
      toast.success('Share link copied', {
        description: 'Anyone signed in can open it. The pattern travels inside the link.',
      })
    } catch (e) {
      toast.error(`Could not copy: ${errorMessage(e)}`)
    }
  }

  const downloadPng = async (p: PatternRow) => {
    if (!engine) return
    try {
      downloadBlob(`${fileSlug(p.name)}.png`, await patternPng(engine, p.rle))
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <PageHeader
        title="My patterns"
        description="Everything you have saved from the simulator or imported."
        actions={
          <Button size="sm" variant="outline" asChild>
            <Link to="/import-export">Import RLE</Link>
          </Button>
        }
      />

      {offline ? (
        <EmptyState title="Your patterns could not be loaded">
          The pattern database could not be reached ({errorMessage(error)}).
        </EmptyState>
      ) : isLoading ? (
        <div className="grid gap-px border bg-border sm:grid-cols-2 xl:grid-cols-3">
          {[...Array(6).keys()].map((i) => (
            <div key={i} className="bg-background p-4">
              <Skeleton className="h-32" />
            </div>
          ))}
        </div>
      ) : !mine.length ? (
        <EmptyState title="Nothing saved yet">
          Draw something in the{' '}
          <Link to="/simulator" className="underline">
            simulator
          </Link>{' '}
          and press Save grid, or{' '}
          <Link to="/import-export" className="underline">
            import an RLE file
          </Link>
          .
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative sm:w-72">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search your patterns"
                aria-label="Search your patterns"
                className="pl-8"
              />
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="tabular-nums">
                {visible.length} of {mine.length}
              </span>
              <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
                <SelectTrigger size="sm" className="w-44" aria-label="Sort by">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SORTS).map(([key, s]) => (
                    <SelectItem key={key} value={key}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {!visible.length ? (
            <EmptyState title="Nothing matches that search" />
          ) : (
            <ul className="grid gap-px border bg-border sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((p) => (
                <li key={p.id} className="flex gap-4 bg-background p-4">
                  <button
                    type="button"
                    onClick={() => open(p)}
                    aria-label={`Open ${p.name} in the simulator`}
                  >
                    <PatternThumb engine={engine} rle={p.rle} size={96} />
                  </button>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs tracking-wide text-muted-foreground uppercase">
                          {p.kind}
                        </div>
                        <div className="truncate font-medium">{p.name}</div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7 shrink-0"
                            aria-label={`More for ${p.name}`}
                          >
                            <EllipsisIcon className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => setEditing(p)}>
                            <PencilIcon />
                            Rename and edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => duplicate.mutate(p)}>
                            <CopyIcon />
                            Duplicate
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => copyLink(p)}>
                            <LinkIcon />
                            Copy share link
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onSelect={() => downloadText(`${fileSlug(p.name)}.rle`, p.rle)}
                          >
                            <DownloadIcon />
                            Download RLE
                          </DropdownMenuItem>
                          <DropdownMenuItem disabled={!engine} onSelect={() => downloadPng(p)}>
                            <ImageIcon />
                            Download PNG
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onSelect={() => setToDelete(p)}>
                            <Trash2Icon />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <div className="text-xs text-muted-foreground tabular-nums">
                      {p.width} × {p.height} · {p.population.toLocaleString()} cells
                      {p.rule !== 'B3/S23' ? ` · ${p.rule}` : ''}
                    </div>
                    {p.description ? (
                      <p className="line-clamp-2 text-sm text-muted-foreground">{p.description}</p>
                    ) : null}
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <span className="text-xs text-muted-foreground">
                        {p.updated_at
                          ? `Changed ${formatDistanceToNow(new Date(p.updated_at), { addSuffix: true })}`
                          : null}
                      </span>
                      <Button size="sm" variant="outline" onClick={() => open(p)}>
                        <PlayIcon />
                        Open
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <EditDialog pattern={editing} onOpenChange={(o) => !o && setEditing(null)} />

      <AlertDialog open={Boolean(toDelete)} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{toDelete?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes it from your patterns for good. Share links you sent keep working,
              because they carry the pattern themselves.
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

export const Route = createFileRoute('/_authenticated/_app/my-patterns/')({
  component: MyPatternsPage,
})
