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

/** Every kind of pattern the website shows, in page order. */
export type SiteKind = BuiltinPattern['kind'] | 'Growth'

/** One pattern on the website: the app's library patterns plus a few extra ones shown only here. */
export interface SiteShow {
  id: string
  name: string
  kind: SiteKind
  rle: string
  cols: number
  rows: number
  speed: number
  wrap: boolean
  resetAfter?: number
  fact: string
  /** Whether the app's pattern library has it, one click away. */
  inLibrary: boolean
}

/*
 * Patterns that are not in the app's library but are worth seeing. Every RLE
 * here was checked by simulation: the still lifes never change, the
 * oscillators and spaceships return to their shape after the stated period.
 */
const EXTRA: SiteShow[] = [
  {
    id: 'boat',
    name: 'Boat',
    kind: 'Still life',
    rle: '2o$obo$bo!',
    cols: 16,
    rows: 10,
    speed: 2,
    wrap: false,
    fact: 'Five cells. The only five-cell still life.',
    inLibrary: false,
  },
  {
    id: 'ship',
    name: 'Ship',
    kind: 'Still life',
    rle: '2o$obo$b2o!',
    cols: 16,
    rows: 10,
    speed: 2,
    wrap: false,
    fact: 'A boat with one more cell, closing the hull.',
    inLibrary: false,
  },
  {
    id: 'tub',
    name: 'Tub',
    kind: 'Still life',
    rle: 'bo$obo$bo!',
    cols: 16,
    rows: 10,
    speed: 2,
    wrap: false,
    fact: 'Four cells around an empty middle that never fills.',
    inLibrary: false,
  },
  {
    id: 'pond',
    name: 'Pond',
    kind: 'Still life',
    rle: 'b2o$o2bo$o2bo$b2o!',
    cols: 16,
    rows: 10,
    speed: 2,
    wrap: false,
    fact: 'Eight cells in a ring, a common sight in settled soups.',
    inLibrary: false,
  },
  {
    id: 'snake',
    name: 'Snake',
    kind: 'Still life',
    rle: '2obo$ob2o!',
    cols: 16,
    rows: 10,
    speed: 2,
    wrap: false,
    fact: 'Six cells in two offset rows.',
    inLibrary: false,
  },
  {
    id: 'eater-1',
    name: 'Eater 1',
    kind: 'Still life',
    rle: '2o$obo$2bo$2b2o!',
    cols: 16,
    rows: 10,
    speed: 2,
    wrap: false,
    fact: 'Also called the fishhook. It swallows an incoming glider and repairs itself.',
    inLibrary: false,
  },
  {
    id: 'clock',
    name: 'Clock',
    kind: 'Oscillator',
    rle: '2bo$obo$bobo$bo!',
    cols: 16,
    rows: 10,
    speed: 3,
    wrap: false,
    fact: 'Six cells that tick between two shapes, period 2.',
    inLibrary: false,
  },
  {
    id: 'octagon-2',
    name: 'Octagon 2',
    kind: 'Oscillator',
    rle: '3b2o$2bo2bo$bo4bo$o6bo$o6bo$bo4bo$2bo2bo$3b2o!',
    cols: 24,
    rows: 15,
    speed: 4,
    wrap: false,
    fact: 'An octagon of 16 cells that pulses with period 5.',
    inLibrary: false,
  },
  {
    id: 'figure-eight',
    name: 'Figure eight',
    kind: 'Oscillator',
    rle: '3o$3o$3o$3b3o$3b3o$3b3o!',
    cols: 24,
    rows: 15,
    speed: 4,
    wrap: false,
    fact: 'Two touching squares that cycle through 8 shapes. One of the first oscillators found, in 1970.',
    inLibrary: false,
  },
  {
    id: 'koks-galaxy',
    name: 'Kok’s galaxy',
    kind: 'Oscillator',
    rle: '6ob2o$6ob2o$7b2o$2o5b2o$2o5b2o$2o5b2o$2o$2ob6o$2ob6o!',
    cols: 24,
    rows: 15,
    speed: 4,
    wrap: false,
    fact: 'Four arms that spin like a pinwheel, period 8.',
    inLibrary: false,
  },
  {
    id: 'hwss',
    name: 'Heavyweight spaceship',
    kind: 'Spaceship',
    rle: '2b2o$o4bo$6bo$o5bo$b6o!',
    cols: 32,
    rows: 20,
    speed: 8,
    wrap: true,
    fact: 'The largest of the three classic c/2 ships. Any longer and it falls apart.',
    inLibrary: false,
  },
  {
    id: 'loafer',
    name: 'Loafer',
    kind: 'Spaceship',
    rle: 'b2o2bob2o$o2bo2b2o$bobo$2bo$8bo$6b3o$5bo$6bo$7b2o!',
    cols: 32,
    rows: 20,
    speed: 7,
    wrap: true,
    fact: 'Found in 2013. Crawls one cell every 7 generations: c/7.',
    inLibrary: false,
  },
  {
    id: 'copperhead',
    name: 'Copperhead',
    kind: 'Spaceship',
    rle: 'b2o2b2o$3b2o$3b2o$obo2bobo$o6bo2$o6bo$b2o2b2o$2b4o2$3b2o$3b2o!',
    cols: 20,
    rows: 32,
    speed: 10,
    wrap: true,
    fact: 'Found in 2016, a surprisingly small ship at the slow speed of c/10.',
    inLibrary: false,
  },
  {
    id: 'pi-heptomino',
    name: 'Pi-heptomino',
    kind: 'Methuselah',
    rle: '3o$obo$obo!',
    cols: 64,
    rows: 40,
    speed: 20,
    wrap: false,
    resetAfter: 220,
    fact: 'Seven cells shaped like π. Settles after 173 generations.',
    inLibrary: false,
  },
  {
    id: 'b-heptomino',
    name: 'B-heptomino',
    kind: 'Methuselah',
    rle: 'ob2o$3o$bo!',
    cols: 64,
    rows: 40,
    speed: 20,
    wrap: false,
    resetAfter: 200,
    fact: 'Settles after 148 generations, and turns up inside many larger machines.',
    inLibrary: false,
  },
  {
    id: 'thunderbird',
    name: 'Thunderbird',
    kind: 'Methuselah',
    rle: '3o2$bo$bo$bo!',
    cols: 64,
    rows: 40,
    speed: 20,
    wrap: false,
    resetAfter: 300,
    fact: 'Six cells, a T with a gap, that run for 243 generations.',
    inLibrary: false,
  },
  {
    id: 'rabbits',
    name: 'Rabbits',
    kind: 'Methuselah',
    rle: 'o3b3o$3o2bo$bo!',
    cols: 120,
    rows: 75,
    speed: 40,
    wrap: true,
    resetAfter: 1500,
    fact: 'Nine cells that take 17,331 generations to settle on an infinite grid.',
    inLibrary: false,
  },
  {
    id: 'ten-cell-growth',
    name: 'Ten-cell grower',
    kind: 'Growth',
    rle: '6bo$4bob2o$4bobo$4bo$2bo$obo!',
    cols: 120,
    rows: 75,
    speed: 30,
    wrap: false,
    resetAfter: 480,
    fact: 'The fewest cells known to grow forever. It turns into a switch engine that lays blocks without end.',
    inLibrary: false,
  },
  {
    id: 'five-by-five-growth',
    name: '5×5 grower',
    kind: 'Growth',
    rle: '3obo$o$3b2o$b2obo$obobo!',
    cols: 120,
    rows: 75,
    speed: 30,
    wrap: false,
    resetAfter: 480,
    fact: 'Thirteen cells that fit inside a 5×5 square and still grow forever.',
    inLibrary: false,
  },
  {
    id: 'one-high-growth',
    name: 'One-cell-high grower',
    kind: 'Growth',
    rle: '8ob5o3b3o6b7ob5o!',
    cols: 120,
    rows: 75,
    speed: 30,
    wrap: false,
    resetAfter: 480,
    fact: 'A single row of cells, 39 wide, that grows forever.',
    inLibrary: false,
  },
]

/** All patterns on the website: the library first, then the extras. */
export const SITE_SHOWS: SiteShow[] = [
  ...PATTERN_SHOWS.map(({ pattern, ...show }) => ({
    id: pattern.id,
    name: pattern.name,
    kind: pattern.kind,
    rle: pattern.rle,
    ...show,
    inLibrary: true,
  })),
  ...EXTRA,
]

export const KINDS: { kind: SiteKind; plural: string; slug: string; text: string }[] = [
  {
    kind: 'Still life',
    plural: 'Still lifes',
    slug: 'still-lifes',
    text: 'Patterns where every live cell has two or three neighbours and no empty cell has exactly three. Nothing ever changes. Random soups leave thousands of them behind.',
  },
  {
    kind: 'Oscillator',
    plural: 'Oscillators',
    slug: 'oscillators',
    text: 'Patterns that return to their starting shape, in the same place, after a fixed number of generations: the period. Since 2023 it is known that every period exists.',
  },
  {
    kind: 'Spaceship',
    plural: 'Spaceships',
    slug: 'spaceships',
    text: 'Patterns that return to their starting shape shifted across the grid, so they travel. Their speed is written as a fraction of c, one cell per generation. Nothing in empty space goes faster than c/2.',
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
    text: 'Small patterns that take a very long time to settle down, throwing off debris and gliders on the way. Named after the longest-lived man in the Bible.',
  },
  {
    kind: 'Growth',
    plural: 'Endless growth',
    slug: 'growth',
    text: 'Tiny patterns whose population never stops rising. Most of them become a switch engine: a small engine that crawls away, leaving a trail of blocks behind it.',
  },
]

export function countOfKind(kind: SiteKind): number {
  return SITE_SHOWS.filter((s) => s.kind === kind).length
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
  {
    rule: 'B36/S125',
    name: '2×2',
    density: 0.35,
    resetAfter: 300,
    text: 'Blocks of 2×2 cells behave like single cells of a coarser Life.',
  },
  {
    rule: 'B1357/S1357',
    name: 'Replicator',
    density: 0.02,
    resetAfter: 120,
    text: 'Every pattern copies itself again and again, like a fractal.',
  },
  {
    rule: 'B3/S12345',
    name: 'Maze',
    density: 0.06,
    resetAfter: 250,
    text: 'Patterns grow into long winding corridors that look like a maze.',
  },
  {
    rule: 'B35678/S5678',
    name: 'Diamoeba',
    density: 0.5,
    resetAfter: 400,
    text: 'Large diamond-shaped blobs that slowly grow and shrink.',
  },
  {
    rule: 'B368/S245',
    name: 'Morley',
    density: 0.35,
    resetAfter: 300,
    text: 'Also called Move. Rich in small spaceships and puffers.',
  },
  {
    rule: 'B4678/S35678',
    name: 'Anneal',
    density: 0.5,
    resetAfter: 300,
    text: 'Live and dead regions smooth out, like metal cooling into grains.',
  },
  {
    rule: 'B3/S45678',
    name: 'Coral',
    density: 0.1,
    resetAfter: 300,
    text: 'Crowded cells survive, so patterns creep outwards like a coral reef.',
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
    year: '1962',
    tag: 'Theory',
    title: 'The Garden of Eden theorem',
    text: 'Edward F. Moore shows that some cellular automata have patterns that can never arise from any earlier pattern. John Myhill proves the converse in 1963. Life turns out to be one of them.',
  },
  {
    year: '1966',
    tag: 'Publication',
    title: 'Theory of Self-Reproducing Automata',
    text: 'Arthur Burks edits and publishes von Neumann’s unfinished work, nine years after his death. It inspires a generation to look for simpler self-copying systems.',
  },
  {
    year: '1969',
    tag: 'Invention',
    title: 'Conway’s Game of Life',
    text: 'At Cambridge, John Horton Conway and his students try rule after rule on Go boards and graph paper. He wants the simplest rules where growth is neither certain nor impossible, and settles on B3/S23.',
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
    title: 'The glider and the first spaceships',
    text: 'Richard Guy spots the glider, the first spaceship. Conway finds the lightweight spaceship soon after. Oscillators of periods 2, 3, 4, 8, 14, 15 and 30 are found in the first months.',
  },
  {
    year: '1970',
    tag: 'Discovery',
    title: 'The Gosper glider gun',
    text: 'Conway offers $50 for a pattern that grows forever, betting there is none. A team led by Bill Gosper at MIT wins it in November with a gun that fires a glider every 30 generations.',
  },
  {
    year: '1971',
    tag: 'Community',
    title: 'Lifeline',
    text: 'Robert Wainwright starts Lifeline, the first newsletter for Life enthusiasts. It spreads new discoveries by post, years before the internet.',
  },
  {
    year: '1971',
    tag: 'Discovery',
    title: 'Puffers, breeders and the first Garden of Eden',
    text: 'Gosper finds puffer trains, which leave debris behind as they travel, and a breeder whose population grows with the square of time. Roger Banks finds the first pattern that can never be reached, 9 by 33 cells.',
  },
  {
    year: '1982',
    tag: 'Theory',
    title: 'Life can compute',
    text: 'In “Winning Ways for your Mathematical Plays”, Elwyn Berlekamp, Conway and Richard Guy sketch how gliders and guns can build logic gates and memory: Life can, in principle, compute anything a computer can.',
  },
  {
    year: '1984',
    tag: 'Algorithm',
    title: 'Hashlife',
    text: 'Bill Gosper publishes Hashlife, which remembers repeated pieces of a pattern and can leap over enormous numbers of generations at once.',
  },
  {
    year: '1989',
    tag: 'Search',
    title: 'Computers start searching',
    text: 'Dean Hickerson writes the first program that searches for oscillators and spaceships. Within months it finds ships nobody had drawn by hand.',
  },
  {
    year: '1991',
    tag: 'Discovery',
    title: 'The Cordership',
    text: 'A diagonal spaceship built from 13 switch engines, the first large ship made by combining smaller engines. In 2017 a version with just two engines turns up.',
  },
  {
    year: '1996',
    tag: 'Construction',
    title: 'Herschel conduits',
    text: 'David Buckingham shows that a small signal called a Herschel can be steered around the grid by stable parts. It means oscillators of any period from 61 upwards can be built.',
  },
  {
    year: '2000',
    tag: 'Construction',
    title: 'A Turing machine in Life',
    text: 'Paul Rendell builds a working Turing machine out of Life patterns, making the theory of 1982 concrete. In 2010 he extends it to a fully universal one.',
  },
  {
    year: '2004',
    tag: 'Construction',
    title: 'The Caterpillar',
    text: 'An enormous spaceship that moves at 17c/45, a speed no small ship reaches. It is built, not found, from many cooperating parts.',
  },
  {
    year: '2005',
    tag: 'Software',
    title: 'Golly',
    text: 'Andrew Trevorrow and Tom Rokicki release Golly, a free program with Hashlife that becomes the standard tool for exploring huge patterns.',
  },
  {
    year: '2006',
    tag: 'Construction',
    title: 'The OTCA metapixel',
    text: 'Brice Due builds a 2048×2048 block that acts like a single cell. A grid of them runs Life, or any other Life-like rule, inside Life.',
  },
  {
    year: '2010',
    tag: 'Discovery',
    title: 'Gemini',
    text: 'Andrew J. Wade builds Gemini, the first spaceship that travels by building a copy of itself and destroying the original. It is also the first ship to move at an oblique angle.',
  },
  {
    year: '2013',
    tag: 'Discovery',
    title: 'The Snark',
    text: 'Mike Playle finds the Snark, a small, fast, stable reflector that turns a glider by 90 degrees. It makes many large constructions far smaller.',
  },
  {
    year: '2014',
    tag: 'Discovery',
    title: 'Waterbear',
    text: 'Brett Berger builds the waterbear, the first fast oblique spaceship, moving 23 cells across and 5 down every 79 generations.',
  },
  {
    year: '2015',
    tag: 'Community',
    title: 'Catagolue',
    text: 'Adam P. Goucher launches Catagolue, a shared census where volunteers run vast numbers of random soups and record every object that settles out of them.',
  },
  {
    year: '2016',
    tag: 'Discovery',
    title: 'Copperhead and a smaller Garden of Eden',
    text: 'The copperhead, a small c/10 spaceship, is found in March. Steven Eker finds the smallest known Garden of Eden: 57 cells in an 8 by 12 box.',
  },
  {
    year: '2018',
    tag: 'Discovery',
    title: 'Sir Robin',
    text: 'Adam P. Goucher and Tom Rokicki find the first elementary knightship, a spaceship that moves like a chess knight: two cells one way, one cell the other.',
  },
  {
    year: '2019',
    tag: 'Discovery',
    title: 'David Hilbert',
    text: 'Luka Okanishi and a collaborator find the first oscillator with period 23, one of the last few periods still missing.',
  },
  {
    year: '2020',
    tag: 'Legacy',
    title: 'John Conway, 1937 to 2020',
    text: 'Conway dies on 11 April 2020, aged 82, of complications from COVID-19. Life remains his best-known creation, though he sometimes grumbled that it overshadowed his work on numbers, groups and games.',
  },
  {
    year: '2022',
    tag: 'Theory',
    title: 'Fifteen gliders are enough',
    text: 'A team shows that any pattern that can be built by crashing gliders together can be built from just 15 of them. The same year, Ilkka Törmä and Ville Salo find still lifes that no glider collision can ever build.',
  },
  {
    year: '2022',
    tag: 'Publication',
    title: 'The textbook',
    text: 'Nathaniel Johnston and Dave Greene publish “Conway’s Game of Life: Mathematics and Construction”, the first full textbook on the subject.',
  },
  {
    year: '2023',
    tag: 'Discovery',
    title: 'Every period exists',
    text: 'Mitchell Riley finds the first period-19 oscillator in July, and Nico Brown one with period 41. A paper in December proves Life is omniperiodic: there is an oscillator for every period.',
  },
  {
    year: '2024',
    tag: 'Construction',
    title: 'A 32-bit computer',
    text: 'A Life enthusiast releases “323”, a working 32-bit computer built in Life, with its own assembler and documentation.',
  },
  {
    year: '2025',
    tag: 'Discovery',
    title: 'Every 23-cell still life',
    text: 'In December the last of the 1,646,147 still lifes with 23 cells gets a glider recipe, completing a project that ran for years. Earlier that year the first period-14 glider gun is found.',
  },
]

export const FAQ: { q: string; a: string[] }[] = [
  {
    q: 'What is the Game of Life?',
    a: [
      'A cellular automaton invented by the mathematician John Conway around 1970. A grid of cells evolves in generations, following four rules about how many live neighbours each cell has.',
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
    q: 'What does B3/S23 mean?',
    a: [
      'It is the rule in short. B lists the neighbour counts that bring an empty cell to life, S the counts that keep a live cell alive. Conway’s Life is born on 3 and survives on 2 or 3.',
      'Older books write the same rule as 23/3, survival first.',
    ],
  },
  {
    q: 'How fast can a pattern move?',
    a: [
      'A cell can only affect its neighbours, so no signal can travel faster than one cell per generation. Life fans call that speed c, the speed of light.',
      'Spaceships in empty space are slower still: at most c/2 straight across, like the lightweight spaceship, and c/4 diagonally, like the glider.',
    ],
  },
  {
    q: 'Can a pattern grow forever?',
    a: [
      'Yes. Conway thought not and offered $50 for a counterexample. Bill Gosper’s glider gun won it in 1970: it fires a new glider every 30 generations, forever.',
      'The smallest known patterns that grow forever have just 10 cells.',
    ],
  },
  {
    q: 'Can Life really compute?',
    a: [
      'Yes. Streams of gliders can carry bits, and collisions between them act as logic gates. With enough space, Life can run any program a computer can.',
      'People have built a Turing machine, a calculator that prints the digits of pi, and in 2024 a 32-bit computer, all out of Life patterns.',
    ],
  },
  {
    q: 'If I know the rules, can I predict what happens?',
    a: [
      'Not in general. Because Life can compute, asking whether a pattern ever dies out is like asking whether a program ever stops, and that question has no general answer.',
      'For most patterns the only way to find out is to run them.',
    ],
  },
  {
    q: 'What happens to a random soup?',
    a: [
      'It churns for a while, then settles into “ash”: a scattering of still lifes and blinkers, plus a few gliders flying off. On a big grid that can take thousands of generations.',
      'The block, the blinker and the beehive are by far the most common things left behind.',
    ],
  },
  {
    q: 'Is every period possible?',
    a: [
      'Yes, as of 2023. Oscillators of most periods were found over the decades, and the last two gaps, 19 and 41, were filled that year. Life is “omniperiodic”.',
    ],
  },
  {
    q: 'Can I run Life backwards?',
    a: [
      'Not uniquely. Many different patterns can lead to the same next generation, so the past is usually ambiguous.',
      'Some patterns, called Gardens of Eden, have no past at all: no pattern turns into them. The app’s rewind works because it remembers earlier generations, not by running the rules in reverse.',
    ],
  },
  {
    q: 'Are people still discovering new patterns?',
    a: [
      'Every month. An online community searches with clever programs and shared computing power, and new oscillators, spaceships and guns are reported all the time.',
      'Recent finds include the first period-14 glider gun in 2025 and much smaller oblique spaceships.',
    ],
  },
  {
    q: 'How many Life-like rules are there?',
    a: [
      'Each of the nine neighbour counts, 0 to 8, can be in the birth list or not, and in the survival list or not. That gives 2¹⁸ = 262,144 Life-like rules.',
      'Only a handful are as interesting as Conway’s, which is part of why his choice is remarkable.',
    ],
  },
  {
    q: 'Can I use patterns from LifeWiki or Golly?',
    a: [
      'Yes. Copy a pattern’s RLE text and paste it into the simulator or the import page. If the RLE names another Life-like rule, the simulator switches to it.',
      'You can copy any pattern back out as RLE, too.',
    ],
  },
  {
    q: 'Is the grid infinite?',
    a: [
      'No. The grid has a fixed size, from 80×50 up to 640×400 cells. Its edges either wrap around to the opposite side or stay permanently empty.',
      'That matters for big patterns: a methuselah that settles on an infinite grid may behave differently when its gliders wrap around.',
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
      'Any Life-like rule written in B/S notation. Conway, HighLife, Seeds, Day & Night and Life without death are one click away, the rule lab runs several side by side, and pasted RLE can bring its own rule.',
    ],
  },
  {
    q: 'How does the app know what a pattern is doing?',
    a: [
      'Every generation gets a fingerprint of its cells and of its shape. When the same cells come back, the pattern is a still life or an oscillator, and the gap is its period.',
      'When the same shape comes back somewhere else, it is a spaceship, and the distance gives its speed.',
    ],
  },
  {
    q: 'Where can I learn more?',
    a: [
      'LifeWiki and the ConwayLife forums are where the community records its discoveries. Golly is the classic desktop program for huge patterns.',
      'For a deep dive, read “Conway’s Game of Life: Mathematics and Construction” by Nathaniel Johnston and Dave Greene. The science and glossary pages here are a good start, too.',
    ],
  },
]
