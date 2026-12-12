/*
 * Client-safe: what the app can be searched for. Add a page here when you add
 * a route, and it shows up in the header search (⌘K).
 */

/** Every page the search can jump to. The router checks these against its routes. */
export type AppPath =
  | '/simulator'
  | '/library'
  | '/my-patterns'
  | '/import-export'
  | '/analysis'
  | '/rule-lab'
  | '/challenges'
  | '/activity-logs'
  | '/settings'
  | '/settings/simulator'
  | '/settings/account'

export interface PageEntry {
  to: AppPath
  title: string
  /** What the page is for, shown beside the title. */
  detail: string
  /** Other words that should find it, beyond the title and the detail. */
  keywords: string
}

export const PAGES: PageEntry[] = [
  {
    to: '/simulator',
    title: 'Simulator',
    detail: 'Draw, run and step the Game of Life',
    keywords: 'game of life conway grid cells patterns glider gun rle play step population',
  },
  {
    to: '/library',
    title: 'Pattern library',
    detail: 'Browse well-known patterns and open them',
    keywords: 'gliders guns oscillators spaceships still lifes methuselahs classic browse',
  },
  {
    to: '/my-patterns',
    title: 'My patterns',
    detail: 'Your saved patterns: rename, duplicate, share',
    keywords: 'saved mine creations rename duplicate delete share link',
  },
  {
    to: '/import-export',
    title: 'Import and export',
    detail: 'Bring in RLE files, download RLE or PNG',
    keywords: 'upload rle golly lifewiki download png image file',
  },
  {
    to: '/analysis',
    title: 'Analysis',
    detail: 'What a pattern becomes, and its population',
    keywords: 'chart period oscillator spaceship still life detect stabilise statistics',
  },
  {
    to: '/rule-lab',
    title: 'Rule lab',
    detail: 'Compare rules side by side, or write your own',
    keywords: 'highlife seeds day night b/s custom rule variants compare',
  },
  {
    to: '/challenges',
    title: 'Challenges',
    detail: 'Puzzles with progress tracking',
    keywords: 'puzzles goals learn oscillator spaceship methuselah progress',
  },
  {
    to: '/activity-logs',
    title: 'Activity logs',
    detail: 'What the server and the worker wrote',
    keywords: 'logs errors warnings info worker events',
  },
  {
    to: '/settings',
    title: 'General settings',
    detail: 'Theme, text size, motion',
    keywords: 'preferences appearance dark light mode font size animations',
  },
  {
    to: '/settings/simulator',
    title: 'Simulator settings',
    detail: 'Grid size, wrap, speed, colours, shortcuts',
    keywords: 'defaults grid size wrap speed colour color cells keyboard shortcuts keys',
  },
  {
    to: '/settings/account',
    title: 'Account',
    detail: 'Who is signed in, sign out, reset choices',
    keywords: 'profile email logout sign out user reset',
  },
]

/**
 * How well `name` answers the query, lower being better; null when it does
 * not. An exact name beats one that starts with it, which beats a match on
 * a later word, which beats a match anywhere in the name or in `extra`.
 */
export function rankMatch(name: string, extra: string, query: string): number | null {
  const q = query.trim().toLowerCase()
  if (!q) return null
  const n = name.toLowerCase()
  if (n === q) return 0
  if (n.startsWith(q)) return 1
  if (n.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(q))) return 2
  if (n.includes(q)) return 3
  return extra.toLowerCase().includes(q) ? 4 : null
}
