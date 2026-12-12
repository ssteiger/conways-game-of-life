/*
 * Client-only: getting a pattern from another page into the simulator.
 *
 * Within the app, `openInSimulator` leaves the pattern in sessionStorage and
 * the simulator picks it up when it opens. Share links carry the RLE itself in
 * the URL's hash (`/simulator#rle=…`), so they work for anyone who can sign in
 * and the pattern never reaches the server.
 */

const PENDING_KEY = 'simulator-pending-pattern'

export interface PendingPattern {
  rle: string
  id?: string
  name?: string
  /** Rule to switch to after loading, when the RLE doesn't name one. */
  rule?: string
}

export function setPendingPattern(pattern: PendingPattern) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(pattern))
  } catch {
    // Storage full or blocked: the simulator opens with its default.
  }
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(value: string): string {
  const b64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)))
}

/** A link that opens the pattern in the simulator. */
export function shareLink(rle: string): string {
  return `${window.location.origin}/simulator#rle=${toBase64Url(rle)}`
}

/**
 * The pattern the simulator should open with, if any: a share link's hash
 * first, then one left by another page. Both are used up by reading them.
 */
export function takePendingPattern(): PendingPattern | null {
  try {
    const hash = new URLSearchParams(window.location.hash.slice(1)).get('rle')
    if (hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname)
      return { rle: fromBase64Url(hash) }
    }
  } catch {
    // A mangled link: fall through to the default.
  }
  try {
    const raw = sessionStorage.getItem(PENDING_KEY)
    if (!raw) return null
    sessionStorage.removeItem(PENDING_KEY)
    const parsed = JSON.parse(raw) as PendingPattern
    return typeof parsed.rle === 'string' ? parsed : null
  } catch {
    return null
  }
}

export function downloadText(filename: string, text: string, type = 'text/plain') {
  downloadBlob(filename, new Blob([text], { type }))
}

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** A file name from a pattern name: "Gosper glider gun" → "gosper-glider-gun". */
export function fileSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'pattern'
  )
}
