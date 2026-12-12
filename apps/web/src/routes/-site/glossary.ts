/** Words Life enthusiasts use, in plain language. Sorted alphabetically when shown. */
export const GLOSSARY: { term: string; text: string }[] = [
  {
    term: 'Ash',
    text: 'The still lifes, blinkers and stray gliders that are left once a random soup has settled down.',
  },
  {
    term: 'B/S notation',
    text: 'A short way to write a rule. B lists the neighbour counts that give birth, S the counts that let a cell survive. Conway’s Life is B3/S23.',
  },
  {
    term: 'Block',
    text: 'A 2×2 square of live cells. The smallest and most common still life.',
  },
  {
    term: 'Breeder',
    text: 'A pattern that makes guns, which make spaceships, so its population grows with the square of time instead of in a straight line.',
  },
  {
    term: 'c',
    text: 'The speed of light in Life: one cell per generation, the fastest anything can affect anything else. Speeds are written as fractions of c, like c/4.',
  },
  {
    term: 'Catalyst',
    text: 'A pattern that helps a reaction happen and comes back unharmed, so it can do the same again. Eaters are the simplest catalysts.',
  },
  {
    term: 'Cellular automaton',
    text: 'A grid of cells, each in one of a few states, updated in steps by the same local rule. Life is the best known one.',
  },
  {
    term: 'Conduit',
    text: 'An arrangement of stable parts that takes in a signal, such as a Herschel, and sends it out again somewhere else.',
  },
  {
    term: 'Cordership',
    text: 'A large diagonal spaceship built from switch engines working together, named after Charles Corderman.',
  },
  {
    term: 'Eater',
    text: 'A still life that destroys an incoming object, usually a glider, and repairs itself in a few generations.',
  },
  {
    term: 'Engine',
    text: 'The active part of a spaceship, puffer or gun that keeps the rest of it going.',
  },
  {
    term: 'Garden of Eden',
    text: 'A pattern that no other pattern can turn into, so it can only exist as a starting point. Also called an orphan.',
  },
  {
    term: 'Generation',
    text: 'One tick of the clock, in which every cell is updated at the same time.',
  },
  {
    term: 'Glider',
    text: 'Five cells that move one cell diagonally every four generations. The smallest spaceship, and the workhorse of Life engineering.',
  },
  {
    term: 'Glider synthesis',
    text: 'Building a pattern by crashing gliders into each other. It is how most constructions are put together.',
  },
  {
    term: 'Gun',
    text: 'An oscillator that shoots out a spaceship every period. The Gosper glider gun was the first.',
  },
  {
    term: 'Hashlife',
    text: 'An algorithm that stores repeated pieces of a pattern once and can jump ahead by huge numbers of generations.',
  },
  {
    term: 'Herschel',
    text: 'A small seven-cell signal that turns up inside many machines. Conduits pass it around the grid.',
  },
  {
    term: 'Knightship',
    text: 'A spaceship that moves like a chess knight, two cells one way for every cell the other. Sir Robin, from 2018, is the first small one.',
  },
  {
    term: 'Life-like rule',
    text: 'Any rule with two states and the same eight neighbours as Life, where birth and survival depend only on how many neighbours are alive.',
  },
  {
    term: 'Methuselah',
    text: 'A small pattern that takes a very long time to settle. The R-pentomino, with five cells and 1,103 generations, is the classic one.',
  },
  {
    term: 'Moore neighbourhood',
    text: 'The eight cells around a cell, including the diagonals. Named after Edward F. Moore.',
  },
  {
    term: 'Omniperiodic',
    text: 'Having an oscillator for every period. Life was proven omniperiodic in 2023.',
  },
  {
    term: 'Oscillator',
    text: 'A pattern that returns to its starting shape in the same place after a fixed number of generations.',
  },
  {
    term: 'Period',
    text: 'The number of generations an oscillator or spaceship takes to return to its starting shape.',
  },
  {
    term: 'Phase',
    text: 'One of the shapes an oscillator or spaceship passes through during its period.',
  },
  {
    term: 'Population',
    text: 'The number of live cells in a pattern at a given generation.',
  },
  {
    term: 'Puffer',
    text: 'A pattern that moves like a spaceship but leaves debris behind it.',
  },
  {
    term: 'Rake',
    text: 'A puffer whose debris is a stream of spaceships, so it is a moving gun.',
  },
  {
    term: 'Reflector',
    text: 'A pattern that turns an incoming glider around and sends it off in a new direction. The Snark is the best known.',
  },
  {
    term: 'RLE',
    text: 'Run Length Encoded, the standard text format for Life patterns. “3o” means three live cells, “2b” two empty ones, “$” a new row.',
  },
  {
    term: 'Rotor',
    text: 'The cells of an oscillator that change. The cells that never change are its stator.',
  },
  {
    term: 'Snark',
    text: 'A small, stable glider reflector found in 2013 that made many large constructions much smaller.',
  },
  {
    term: 'Soup',
    text: 'A random starting pattern, usually a square filled about half full.',
  },
  {
    term: 'Spaceship',
    text: 'A pattern that returns to its starting shape, shifted somewhere else, so it travels across the grid.',
  },
  {
    term: 'Spark',
    text: 'A few cells thrown off by an oscillator that die immediately, but can nudge nearby patterns.',
  },
  {
    term: 'Still life',
    text: 'A pattern that never changes from one generation to the next.',
  },
  {
    term: 'Switch engine',
    text: 'A tiny engine that travels diagonally. On its own it burns out, but with the right debris it leaves blocks behind forever.',
  },
  {
    term: 'Torus',
    text: 'A grid whose edges wrap around, top to bottom and left to right, like the surface of a doughnut.',
  },
  {
    term: 'Turing complete',
    text: 'Able to run any computation a computer can, given enough space and time. Life is Turing complete.',
  },
  {
    term: 'Twins',
    text: 'Two different patterns that turn into the same pattern one generation later. Their existence is why Gardens of Eden must exist.',
  },
]
