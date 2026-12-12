/**
 * Classic patterns in RLE. The Supabase migration seeds the shared pattern
 * library from this list; the simulator also falls back to it when the
 * database can't be reached. Keep the two in sync when adding patterns.
 */
export interface BuiltinPattern {
  id: string
  name: string
  kind: 'Spaceship' | 'Oscillator' | 'Gun' | 'Methuselah' | 'Still life'
  description: string
  rle: string
}

export const BUILTIN_PATTERNS: BuiltinPattern[] = [
  {
    id: 'glider',
    name: 'Glider',
    kind: 'Spaceship',
    description: 'The smallest spaceship. Moves one cell diagonally every 4 generations.',
    rle: '#N Glider\nx = 3, y = 3, rule = B3/S23\nbo$2bo$3o!',
  },
  {
    id: 'lwss',
    name: 'Lightweight spaceship',
    kind: 'Spaceship',
    description: 'Travels horizontally at c/2.',
    rle: '#N Lightweight spaceship\nx = 5, y = 4, rule = B3/S23\nbo2bo$o$o3bo$4o!',
  },
  {
    id: 'blinker',
    name: 'Blinker',
    kind: 'Oscillator',
    description: 'The smallest oscillator, period 2.',
    rle: '#N Blinker\nx = 3, y = 1, rule = B3/S23\n3o!',
  },
  {
    id: 'pulsar',
    name: 'Pulsar',
    kind: 'Oscillator',
    description: 'A period 3 oscillator with fourfold symmetry.',
    rle: '#N Pulsar\nx = 13, y = 13, rule = B3/S23\n2b3o3b3o2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2$2b3o3b3o$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!',
  },
  {
    id: 'pentadecathlon',
    name: 'Pentadecathlon',
    kind: 'Oscillator',
    description: 'A period 15 oscillator.',
    rle: '#N Pentadecathlon\nx = 10, y = 3, rule = B3/S23\n2bo4bo$2ob4ob2o$2bo4bo!',
  },
  {
    id: 'gosper-glider-gun',
    name: 'Gosper glider gun',
    kind: 'Gun',
    description: 'The first known gun. Fires a glider every 30 generations.',
    rle: '#N Gosper glider gun\nx = 36, y = 9, rule = B3/S23\n24bo$22bobo$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o$2o8bo3bob2o4bobo$10bo5bo7bo$11bo3bo$12b2o!',
  },
  {
    id: 'r-pentomino',
    name: 'R-pentomino',
    kind: 'Methuselah',
    description: 'Five cells that take 1,103 generations to settle.',
    rle: '#N R-pentomino\nx = 3, y = 3, rule = B3/S23\nb2o$2o$bo!',
  },
  {
    id: 'acorn',
    name: 'Acorn',
    kind: 'Methuselah',
    description: 'Seven cells that grow for 5,206 generations.',
    rle: '#N Acorn\nx = 7, y = 3, rule = B3/S23\nbo$3bo$2o2b3o!',
  },
  {
    id: 'diehard',
    name: 'Diehard',
    kind: 'Methuselah',
    description: 'Vanishes completely after 130 generations.',
    rle: '#N Diehard\nx = 8, y = 3, rule = B3/S23\n6bo$2o$bo3b3o!',
  },
  {
    id: 'block',
    name: 'Block',
    kind: 'Still life',
    description: 'The simplest still life: four cells that never change.',
    rle: '#N Block\nx = 2, y = 2, rule = B3/S23\n2o$2o!',
  },
  {
    id: 'beehive',
    name: 'Beehive',
    kind: 'Still life',
    description: 'The most common still life after the block.',
    rle: '#N Beehive\nx = 4, y = 3, rule = B3/S23\nb2o$o2bo$b2o!',
  },
  {
    id: 'loaf',
    name: 'Loaf',
    kind: 'Still life',
    description: 'A seven-cell still life.',
    rle: '#N Loaf\nx = 4, y = 4, rule = B3/S23\nb2o$o2bo$bobo$2bo!',
  },
  {
    id: 'toad',
    name: 'Toad',
    kind: 'Oscillator',
    description: 'A period 2 oscillator made of two offset rows.',
    rle: '#N Toad\nx = 4, y = 2, rule = B3/S23\nb3o$3o!',
  },
  {
    id: 'beacon',
    name: 'Beacon',
    kind: 'Oscillator',
    description: 'Two blocks that blink at their touching corners, period 2.',
    rle: '#N Beacon\nx = 4, y = 4, rule = B3/S23\n2o$2o$2b2o$2b2o!',
  },
  {
    id: 'mwss',
    name: 'Middleweight spaceship',
    kind: 'Spaceship',
    description: 'A slightly larger c/2 orthogonal spaceship.',
    rle: '#N Middleweight spaceship\nx = 6, y = 5, rule = B3/S23\n3bo$bo3bo$o$o4bo$5o!',
  },
]
