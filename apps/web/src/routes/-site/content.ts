import {
  BUILTIN_PATTERNS,
  type BuiltinPattern,
} from '../_authenticated/_app/simulator/-components/builtinPatterns'

/** How each library pattern is shown in a small live grid on the website. */
export interface PatternShow {
  pattern: BuiltinPattern
  cols: number
  rows: number
  speed: number
  wrap: boolean
  resetAfter?: number
  /** A short fact for the caption, in plain words. */
  fact: string
}

const SHOW: Record<string, Omit<PatternShow, 'pattern'>> = {
  glider: {
    cols: 32,
    rows: 20,
    speed: 8,
    wrap: true,
    fact: 'Moves one cell diagonally every 4 generations: c/4.',
  },
  lwss: {
    cols: 32,
    rows: 20,
    speed: 8,
    wrap: true,
    fact: 'Moves two cells sideways every 4 generations: c/2.',
  },
  mwss: {
    cols: 32,
    rows: 20,
    speed: 8,
    wrap: true,
    fact: 'The lightweight spaceship’s bigger sibling, also c/2.',
  },
  blinker: {
    cols: 16,
    rows: 10,
    speed: 3,
    wrap: false,
    fact: 'Three cells that flip between a row and a column.',
  },
  toad: { cols: 16, rows: 10, speed: 3, wrap: false, fact: 'Two offset rows of three, period 2.' },
  beacon: {
    cols: 16,
    rows: 10,
    speed: 3,
    wrap: false,
    fact: 'Two blocks whose inner corners blink, period 2.',
  },
  pulsar: {
    cols: 27,
    rows: 17,
    speed: 4,
    wrap: false,
    fact: 'Returns to its starting shape every 3 generations.',
  },
  pentadecathlon: {
    cols: 32,
    rows: 20,
    speed: 6,
    wrap: false,
    fact: 'Cycles through 15 shapes before repeating.',
  },
  'gosper-glider-gun': {
    cols: 48,
    rows: 30,
    speed: 15,
    wrap: false,
    resetAfter: 400,
    fact: 'Fires a new glider every 30 generations, forever.',
  },
  'r-pentomino': {
    cols: 96,
    rows: 60,
    speed: 30,
    wrap: true,
    resetAfter: 1150,
    fact: 'Five cells that take 1,103 generations to settle.',
  },
  acorn: {
    cols: 96,
    rows: 60,
    speed: 30,
    wrap: true,
    resetAfter: 1200,
    fact: 'Seven cells that keep growing for 5,206 generations.',
  },
  diehard: {
    cols: 40,
    rows: 25,
    speed: 10,
    wrap: true,
    resetAfter: 160,
    fact: 'Churns for 130 generations, then vanishes completely.',
  },
  block: {
    cols: 16,
    rows: 10,
    speed: 2,
    wrap: false,
    fact: 'Four cells, each with three neighbours. Never changes.',
  },
  beehive: {
    cols: 16,
    rows: 10,
    speed: 2,
    wrap: false,
    fact: 'The most common still life after the block.',
  },
  loaf: { cols: 16, rows: 10, speed: 2, wrap: false, fact: 'A seven-cell still life.' },
}

export const PATTERN_SHOWS: PatternShow[] = BUILTIN_PATTERNS.flatMap((pattern) => {
  const show = SHOW[pattern.id]
  return show ? [{ pattern, ...show }] : []
})

export function patternShow(id: string): PatternShow {
  const show = PATTERN_SHOWS.find((p) => p.pattern.id === id)
  if (!show) throw new Error(`Unknown pattern ${id}`)
  return show
}

export const KINDS: { kind: BuiltinPattern['kind']; plural: string; slug: string; text: string }[] =
  [
    {
      kind: 'Still life',
      plural: 'Still lifes',
      slug: 'still-lifes',
      text: 'Patterns where every live cell has two or three neighbours and no empty cell has exactly three. Nothing ever changes.',
    },
    {
      kind: 'Oscillator',
      plural: 'Oscillators',
      slug: 'oscillators',
      text: 'Patterns that return to their starting shape, in the same place, after a fixed number of generations: the period.',
    },
    {
      kind: 'Spaceship',
      plural: 'Spaceships',
      slug: 'spaceships',
      text: 'Patterns that return to their starting shape shifted across the grid, so they travel. Their speed is written as a fraction of c, one cell per generation.',
    },
    {
      kind: 'Gun',
      plural: 'Guns',
      slug: 'guns',
      text: 'Oscillators that emit a spaceship every period. The first gun proved that a pattern can grow forever.',
    },
    {
      kind: 'Methuselah',
      plural: 'Methuselahs',
      slug: 'methuselahs',
      text: 'Small patterns that take a very long time to settle down, throwing off debris and gliders on the way.',
    },
  ]

export function countOfKind(kind: BuiltinPattern['kind']): number {
  return BUILTIN_PATTERNS.filter((p) => p.kind === kind).length
}

export const RULE_VARIANTS = [
  {
    rule: 'B3/S23',
    name: 'Conway',
    density: 0.35,
    resetAfter: 300,
    text: 'The original. Balanced between growth and decay.',
  },
  {
    rule: 'B36/S23',
    name: 'HighLife',
    density: 0.35,
    resetAfter: 300,
    text: 'Adds birth on 6, which gives it a self-copying replicator.',
  },
  {
    rule: 'B2/S',
    name: 'Seeds',
    density: 0.04,
    resetAfter: 300,
    text: 'No cell survives, so the grid erupts into constant motion.',
  },
  {
    rule: 'B3678/S34678',
    name: 'Day & Night',
    density: 0.35,
    resetAfter: 300,
    text: 'Live and empty cells behave alike, so patterns also work in negative.',
  },
  {
    rule: 'B3/S012345678',
    name: 'Life without death',
    density: 0.08,
    resetAfter: 90,
    text: 'Cells never die, so patterns grow into frozen, branching structures.',
  },
]

export const HISTORY = [
  {
    year: '1940s',
    tag: 'Origins',
    title: 'Machines that copy themselves',
    text: 'John von Neumann, following a suggestion from Stanisław Ulam, studies self-replicating machines built on a grid of cells. His rules use 29 states per cell. Life will need only two.',
  },
  {
    year: '1970',
    tag: 'Invention',
    title: 'Conway’s Game of Life',
    text: 'At Cambridge, John Horton Conway searches for the simplest rules that still give unpredictable behaviour. After many variants he settles on B3/S23.',
  },
  {
    year: '1970',
    tag: 'Publication',
    title: 'Scientific American',
    text: 'Martin Gardner describes the game in his “Mathematical Games” column in October. Readers around the world start running it on paper, boards and university computers.',
  },
  {
    year: '1970',
    tag: 'Discovery',
    title: 'The glider and the gun',
    text: 'Richard Guy spots the glider. Conway offers a $50 prize for a pattern that grows forever, and a team led by Bill Gosper at MIT wins it in November with the glider gun.',
  },
  {
    year: '1982',
    tag: 'Theory',
    title: 'Life can compute',
    text: 'In “Winning Ways for your Mathematical Plays”, Elwyn Berlekamp, Conway and Richard Guy sketch how gliders and guns can build logic gates: Life can, in principle, compute anything a computer can.',
  },
  {
    year: '1984',
    tag: 'Algorithm',
    title: 'Hashlife',
    text: 'Bill Gosper publishes Hashlife, which remembers repeated pieces of a pattern and can leap over enormous numbers of generations at once.',
  },
  {
    year: '2000',
    tag: 'Construction',
    title: 'A Turing machine in Life',
    text: 'Paul Rendell builds a working Turing machine out of Life patterns, making the theory of 1982 concrete.',
  },
  {
    year: '2010',
    tag: 'Discovery',
    title: 'Gemini',
    text: 'Andrew J. Wade builds Gemini, the first spaceship that travels by copying itself and destroying the original.',
  },
  {
    year: '2018',
    tag: 'Discovery',
    title: 'Sir Robin',
    text: 'Adam P. Goucher finds the first elementary knightship, a spaceship that moves like a chess knight: two cells one way, one cell the other.',
  },
  {
    year: '2020',
    tag: 'Legacy',
    title: 'John Conway, 1937 to 2020',
    text: 'Conway dies in April 2020, aged 82. Life remains his best-known creation, and new patterns are still being found.',
  },
]

export const FAQ: { q: string; a: string[] }[] = [
  {
    q: 'What is the Game of Life?',
    a: [
      'A cellular automaton invented by the mathematician John Conway in 1970. A grid of cells evolves in generations, following four rules about how many live neighbours each cell has.',
      'It is a “zero-player game”: you choose the starting pattern, and the rules do everything else.',
    ],
  },
  {
    q: 'Is it really a game? Who wins?',
    a: [
      'Nobody. The name is a little tongue in cheek. The fun is in finding patterns that do something interesting, and in predicting what a pattern will become.',
    ],
  },
  {
    q: 'Do I need to install anything?',
    a: [
      'No. The app runs in any modern browser. The simulation engine is Rust compiled to WebAssembly, which every current browser supports, and it runs on your own machine.',
    ],
  },
  {
    q: 'Why do I need an account?',
    a: [
      'Your account keeps the patterns you save, so you can come back to them later on any device.',
      'Signing in uses a one-time code sent to your email, so there is no password to remember.',
    ],
  },
  {
    q: 'Can I use patterns from LifeWiki or Golly?',
    a: [
      'Yes. Copy a pattern’s RLE text and paste it into the simulator. If the RLE names another Life-like rule, the simulator switches to it.',
      'You can copy any pattern back out as RLE, too.',
    ],
  },
  {
    q: 'Is the grid infinite?',
    a: [
      'No. The grid has a fixed size, from 80×50 up to 640×400 cells. Its edges either wrap around to the opposite side or stay permanently empty.',
    ],
  },
  {
    q: 'How far back can I rewind?',
    a: [
      'It depends on the grid size. Rewind snapshots share a memory budget of about 48 MB, so a small grid keeps a much longer history than the largest one.',
    ],
  },
  {
    q: 'Which rules are supported?',
    a: [
      'Any Life-like rule written in B/S notation. Conway, HighLife, Seeds, Day & Night and Life without death are one click away, and pasted RLE can bring its own rule.',
    ],
  },
  {
    q: 'How does the app know what a pattern is doing?',
    a: [
      'Every generation gets a fingerprint of its cells and of its shape. When the same cells come back, the pattern is a still life or an oscillator, and the gap is its period.',
      'When the same shape comes back somewhere else, it is a spaceship, and the distance gives its speed.',
    ],
  },
]
