import * as React from 'react'

/*
 * Client-only: how the simulator starts and how cells are drawn. Kept in
 * localStorage next to the other display preferences. The cell colour and
 * grid lines are written onto <html> (a CSS variable and a data attribute),
 * so every Life canvas in the app picks them up without being told.
 */

export const RULES = [
  { rule: 'B3/S23', name: 'Conway', blurb: 'The classic. Births on 3, survival on 2 or 3.' },
  { rule: 'B36/S23', name: 'HighLife', blurb: 'Like Conway, plus births on 6. Has a replicator.' },
  { rule: 'B2/S', name: 'Seeds', blurb: 'Every cell dies each turn. Explosive growth.' },
  {
    rule: 'B3678/S34678',
    name: 'Day & Night',
    blurb: 'Live and dead cells behave the same way, mirrored.',
  },
  { rule: 'B3/S012345678', name: 'Life without death', blurb: 'Cells never die. Ladders grow.' },
  { rule: 'B1357/S1357', name: 'Replicator', blurb: 'Every pattern copies itself.' },
  { rule: 'B368/S245', name: 'Morley', blurb: 'Also called Move. Rich in spaceships.' },
  { rule: 'B3/S12345', name: 'Maze', blurb: 'Grows into maze-like corridors.' },
] as const

export const GRID_SIZES = [
  { id: '80x50', width: 80, height: 50 },
  { id: '160x100', width: 160, height: 100 },
  { id: '320x200', width: 320, height: 200 },
  { id: '640x400', width: 640, height: 400 },
] as const

export const CELL_COLORS = [
  { id: 'ink', label: 'Ink', hint: 'Follows the theme: black on white, white on black', css: '' },
  { id: 'red', label: 'Signal red', hint: 'For spotting cells at a glance', css: '#e5484d' },
  { id: 'blue', label: 'Blueprint', hint: 'A calm blue', css: '#3e63dd' },
  { id: 'green', label: 'Phosphor', hint: 'Old terminal green', css: '#30a46c' },
  { id: 'amber', label: 'Amber', hint: 'Old terminal amber', css: '#f5a524' },
] as const
export type CellColor = (typeof CELL_COLORS)[number]['id']

export interface SimulatorSettings {
  gridSize: string
  wrap: boolean
  speed: number
  rule: string
  cellColor: CellColor
  gridLines: boolean
  /** Load the Gosper glider gun when the simulator opens with nothing else to show. */
  startWithPattern: boolean
}

export const DEFAULT_SIMULATOR_SETTINGS: SimulatorSettings = {
  gridSize: '160x100',
  wrap: true,
  speed: 15,
  rule: 'B3/S23',
  cellColor: 'ink',
  gridLines: true,
  startWithPattern: true,
}

const KEY = 'simulator-settings'
const listeners = new Set<() => void>()
let cache: SimulatorSettings | null = null

export function readSimulatorSettings(): SimulatorSettings {
  if (cache) return cache
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<SimulatorSettings>
    cache = { ...DEFAULT_SIMULATOR_SETTINGS, ...stored }
  } catch {
    cache = DEFAULT_SIMULATOR_SETTINGS
  }
  return cache
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return
    cache = null
    applySimulatorSettings()
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function useSimulatorSettings(): SimulatorSettings {
  return React.useSyncExternalStore(
    subscribe,
    readSimulatorSettings,
    () => DEFAULT_SIMULATOR_SETTINGS,
  )
}

function save(next: SimulatorSettings) {
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Private windows: the choice lasts until the page closes.
  }
  applySimulatorSettings()
  for (const listener of listeners) listener()
}

export function setSimulatorSetting<K extends keyof SimulatorSettings>(
  key: K,
  value: SimulatorSettings[K],
) {
  save({ ...readSimulatorSettings(), [key]: value })
}

export function resetSimulatorSettings() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Nothing stored to remove.
  }
  save(DEFAULT_SIMULATOR_SETTINGS)
}

export function gridSizeOf(settings: SimulatorSettings) {
  return GRID_SIZES.find((s) => s.id === settings.gridSize) ?? GRID_SIZES[1]
}

/** Writes the drawing choices onto <html>, where the Life canvases read them. */
export function applySimulatorSettings() {
  const root = document.documentElement
  const settings = readSimulatorSettings()
  const color = CELL_COLORS.find((c) => c.id === settings.cellColor)?.css ?? ''
  if (color) root.style.setProperty('--life-cell', color)
  else root.style.removeProperty('--life-cell')
  root.dataset.gridLines = settings.gridLines ? 'on' : 'off'
}

/** The keys the simulator answers to, for the settings page and the simulator's help. */
export const SHORTCUTS = [
  { keys: ['Space'], action: 'Play or pause' },
  { keys: ['→', 'N'], action: 'Step one generation' },
  { keys: ['←', 'B'], action: 'Step back one generation' },
  { keys: ['F'], action: 'Fit the grid to the view' },
  { keys: ['D'], action: 'Draw tool' },
  { keys: ['H'], action: 'Pan tool' },
  { keys: ['⌘K', 'Ctrl K'], action: 'Search the app' },
] as const
