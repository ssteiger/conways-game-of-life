import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
  Textarea,
  cn,
} from '@conways-game-of-life/ui'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  DownloadIcon,
  FileUpIcon,
  ImageIcon,
  LinkIcon,
  PlayIcon,
  SaveIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { toast } from 'sonner'

import { PageHeader } from '~/lib/components/PageChrome'
import { PatternPicker } from '~/lib/life/PatternPicker'
import {
  downloadBlob,
  downloadText,
  fileSlug,
  setPendingPattern,
  shareLink,
} from '~/lib/life/handoff'
import {
  type Engine,
  PATTERNS_QUERY_KEY,
  PatternThumb,
  errorMessage,
  parseRle,
  patternPng,
  useEngine,
  usePatterns,
} from '~/lib/life/patterns'

import { PATTERN_KINDS, createPattern } from '../simulator/-components/patternsApi'

const MAX_FILE_BYTES = 1_000_000

interface Draft {
  key: string
  source: string
  rle: string
  name: string
  kind: string
  width: number
  height: number
  population: number
  rule: string
  comments: string[]
  saved: boolean
}

let nextKey = 0

function toDraft(engine: Engine, rle: string, source: string, fallbackName: string): Draft {
  const parsed = parseRle(engine, rle)
  return {
    key: String(nextKey++),
    source,
    rle,
    name: (parsed.name ?? fallbackName).slice(0, 120) || 'Imported pattern',
    kind: 'Other',
    width: parsed.width,
    height: parsed.height,
    population: parsed.cells.length / 2,
    rule: parsed.rule ?? 'B3/S23',
    comments: parsed.comments,
    saved: false,
  }
}

function DraftCard({
  engine,
  draft,
  offline,
  onChange,
  onRemove,
}: {
  engine: Engine
  draft: Draft
  offline: boolean
  onChange: (patch: Partial<Draft>) => void
  onRemove: () => void
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: () =>
      createPattern({
        data: {
          name: draft.name,
          kind: draft.kind,
          description: draft.comments.join('\n') || null,
          rle: draft.rle,
          rule: draft.rule,
          width: draft.width,
          height: draft.height,
          population: draft.population,
        },
      }),
    onSuccess: async (row) => {
      onChange({ saved: true })
      toast.success(`Saved ${row.name} to your patterns`)
      await queryClient.invalidateQueries({ queryKey: PATTERNS_QUERY_KEY })
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  return (
    <li className="flex gap-4 bg-background p-4">
      <PatternThumb engine={engine} rle={draft.rle} size={96} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start gap-2">
          <Input
            value={draft.name}
            maxLength={120}
            onChange={(e) => onChange({ name: e.target.value, saved: false })}
            aria-label="Pattern name"
            className="h-8"
          />
          <Select value={draft.kind} onValueChange={(kind) => onChange({ kind, saved: false })}>
            <SelectTrigger size="sm" className="w-32 shrink-0" aria-label="Kind">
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
          <Button
            size="icon"
            variant="ghost"
            className="size-8 shrink-0"
            aria-label={`Remove ${draft.name}`}
            onClick={onRemove}
          >
            <XIcon className="size-4" />
          </Button>
        </div>
        <div className="text-xs text-muted-foreground tabular-nums">
          {draft.width} × {draft.height} · {draft.population.toLocaleString()} cells · {draft.rule}{' '}
          · from {draft.source}
        </div>
        {draft.comments.length ? (
          <p className="line-clamp-2 text-xs text-muted-foreground">{draft.comments.join(' ')}</p>
        ) : null}
        <div className="mt-auto flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setPendingPattern({ rle: draft.rle, name: draft.name })
              void navigate({ to: '/simulator' })
            }}
          >
            <PlayIcon />
            Open in simulator
          </Button>
          <Button
            size="sm"
            disabled={offline || draft.saved || save.isPending || !draft.name.trim()}
            onClick={() => save.mutate()}
            title={offline ? 'Saving needs the database' : undefined}
          >
            <SaveIcon />
            {draft.saved ? 'Saved' : save.isPending ? 'Saving…' : 'Save to my patterns'}
          </Button>
        </div>
      </div>
    </li>
  )
}

function ImportCard({ engine, offline }: { engine: Engine; offline: boolean }) {
  const [text, setText] = React.useState('')
  const [drafts, setDrafts] = React.useState<Draft[]>([])
  const [dragging, setDragging] = React.useState(false)
  const fileRef = React.useRef<HTMLInputElement>(null)

  const add = (rle: string, source: string, fallbackName: string): boolean => {
    try {
      const draft = toDraft(engine, rle, source, fallbackName)
      if (!draft.population) throw new Error('it has no live cells')
      setDrafts((d) => [draft, ...d])
      return true
    } catch (e) {
      toast.error(`${source} could not be read: ${errorMessage(e)}`)
      return false
    }
  }

  const readFiles = async (files: FileList | File[]) => {
    for (const file of Array.from(files)) {
      if (file.size > MAX_FILE_BYTES) {
        toast.error(`${file.name} is larger than 1 MB.`)
        continue
      }
      add(await file.text(), file.name, file.name.replace(/\.[^.]+$/, ''))
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Import</CardTitle>
        <CardDescription>
          Paste RLE, or drop .rle files from LifeWiki or Golly. Check each one, then open it or save
          it to your patterns.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="rle-text">Paste RLE</Label>
            <Textarea
              id="rle-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              className="font-mono text-xs"
              placeholder={'#N Glider\nx = 3, y = 3, rule = B3/S23\nbo$2bo$3o!'}
            />
            <Button
              className="self-start"
              disabled={!text.trim()}
              onClick={() => {
                if (add(text, 'pasted text', 'Pasted pattern')) setText('')
              }}
            >
              Read pattern
            </Button>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Upload files</span>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragging(false)
                void readFiles(e.dataTransfer.files)
              }}
              className={cn(
                'flex min-h-40 flex-1 flex-col items-center justify-center gap-2 border border-dashed p-6 text-sm text-muted-foreground transition-colors hover:bg-muted/40',
                dragging && 'bg-muted',
              )}
            >
              <FileUpIcon className="size-6" />
              <span>Drop .rle files here, or click to choose</span>
              <span className="text-xs">Up to 1 MB each</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".rle,.txt,text/plain"
              multiple
              hidden
              onChange={(e) => {
                if (e.target.files) void readFiles(e.target.files)
                e.target.value = ''
              }}
            />
          </div>
        </div>

        {drafts.length ? (
          <ul className="flex flex-col divide-y border">
            {drafts.map((d) => (
              <DraftCard
                key={d.key}
                engine={engine}
                draft={d}
                offline={offline}
                onChange={(patch) =>
                  setDrafts((all) => all.map((x) => (x.key === d.key ? { ...x, ...patch } : x)))
                }
                onRemove={() => setDrafts((all) => all.filter((x) => x.key !== d.key))}
              />
            ))}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  )
}

const CELL_SIZES = [4, 8, 12, 16, 24]

function ExportCard({ engine }: { engine: Engine }) {
  const { rows } = usePatterns()
  const [id, setId] = React.useState<string | undefined>(undefined)
  const [format, setFormat] = React.useState<'rle' | 'png'>('rle')
  const [cell, setCell] = React.useState(12)
  const [dark, setDark] = React.useState(false)
  const [gridLines, setGridLines] = React.useState(true)
  const [preview, setPreview] = React.useState<string | null>(null)

  const pattern = rows.find((p) => p.id === id) ?? rows.find((p) => p.mine) ?? rows[0]

  React.useEffect(() => {
    if (format !== 'png' || !pattern) {
      setPreview(null)
      return
    }
    let url: string | null = null
    let cancelled = false
    patternPng(engine, pattern.rle, { cell, dark, gridLines })
      .then((blob) => {
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setPreview(url)
      })
      .catch(() => !cancelled && setPreview(null))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [engine, pattern, format, cell, dark, gridLines])

  const download = async () => {
    if (!pattern) return
    try {
      if (format === 'rle') downloadText(`${fileSlug(pattern.name)}.rle`, pattern.rle)
      else
        downloadBlob(
          `${fileSlug(pattern.name)}.png`,
          await patternPng(engine, pattern.rle, { cell, dark, gridLines }),
        )
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Export</CardTitle>
        <CardDescription>
          Download any pattern as RLE, for Golly and LifeWiki, or as a PNG picture.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="export-pattern">Pattern</Label>
            <PatternPicker id="export-pattern" rows={rows} value={pattern?.id} onChange={setId} />
          </div>
          <Tabs value={format} onValueChange={(v) => setFormat(v as 'rle' | 'png')}>
            <TabsList>
              <TabsTrigger value="rle">RLE</TabsTrigger>
              <TabsTrigger value="png">PNG</TabsTrigger>
            </TabsList>
          </Tabs>
          {format === 'png' ? (
            <>
              <div className="flex flex-col gap-2">
                <Label htmlFor="export-cell">Cell size</Label>
                <Select value={String(cell)} onValueChange={(v) => setCell(Number(v))}>
                  <SelectTrigger id="export-cell" className="w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CELL_SIZES.map((s) => (
                      <SelectItem key={s} value={String(s)}>
                        {s} px
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2 pb-2">
                <Switch id="export-dark" checked={dark} onCheckedChange={setDark} />
                <Label htmlFor="export-dark">White on black</Label>
              </div>
              <div className="flex items-center gap-2 pb-2">
                <Switch id="export-grid" checked={gridLines} onCheckedChange={setGridLines} />
                <Label htmlFor="export-grid">Grid lines</Label>
              </div>
            </>
          ) : null}
        </div>

        {pattern ? (
          format === 'rle' ? (
            <pre className="max-h-64 overflow-auto border bg-muted/30 p-3 font-mono text-xs whitespace-pre-wrap break-all">
              {pattern.rle}
            </pre>
          ) : preview ? (
            <div className="flex max-h-96 justify-center overflow-auto border bg-muted/30 p-3">
              <img
                src={preview}
                alt={`${pattern.name}, as it will be exported`}
                className="max-w-full"
              />
            </div>
          ) : null
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button disabled={!pattern} onClick={download}>
            {format === 'rle' ? <DownloadIcon /> : <ImageIcon />}
            Download {format.toUpperCase()}
          </Button>
          <Button
            variant="outline"
            disabled={!pattern}
            onClick={async () => {
              if (!pattern) return
              try {
                await navigator.clipboard.writeText(
                  format === 'rle' ? pattern.rle : shareLink(pattern.rle),
                )
                toast.success(format === 'rle' ? 'Copied as RLE' : 'Share link copied')
              } catch (e) {
                toast.error(`Could not copy: ${errorMessage(e)}`)
              }
            }}
          >
            <LinkIcon />
            {format === 'rle' ? 'Copy RLE' : 'Copy share link'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function ImportExportPage() {
  const { engine, error } = useEngine()
  const { offline } = usePatterns()
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <PageHeader
        title="Import and export"
        description="Bring patterns in from other Life programs, or take yours out."
      />
      {error ? (
        <p className="text-sm text-muted-foreground">The pattern engine did not load: {error}</p>
      ) : engine ? (
        <div className="flex max-w-5xl flex-col gap-6">
          <ImportCard engine={engine} offline={offline} />
          <ExportCard engine={engine} />
        </div>
      ) : null}
    </div>
  )
}

export const Route = createFileRoute('/_authenticated/_app/import-export/')({
  component: ImportExportPage,
})
