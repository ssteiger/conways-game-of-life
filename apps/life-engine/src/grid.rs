//! The simulation core: a fixed-size grid of cells, stepped with a Life-like rule.
//! Pure Rust with no WebAssembly dependencies, so it is easy to test natively.

use crate::rule::Rule;

/// What happens at the grid's edges.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Edges {
    /// The grid wraps around like a torus: a glider leaving the right edge re-enters on the left.
    Wrap,
    /// Everything outside the grid is permanently dead.
    Dead,
}

/// Smallest rectangle containing every live cell.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Bounds {
    pub x: u32,
    pub y: u32,
    pub width: u32,
    pub height: u32,
}

#[derive(Clone, Debug)]
pub struct Grid {
    width: u32,
    height: u32,
    /// Row-major, one byte per cell: 1 alive, 0 dead.
    cells: Vec<u8>,
    /// Scratch buffer for the next generation, swapped with `cells` each step.
    next: Vec<u8>,
    pub rule: Rule,
    pub edges: Edges,
    generation: u64,
    population: u32,
}

impl Grid {
    pub fn new(width: u32, height: u32) -> Grid {
        let width = width.max(1);
        let height = height.max(1);
        let len = (width as usize) * (height as usize);
        Grid {
            width,
            height,
            cells: vec![0; len],
            next: vec![0; len],
            rule: Rule::CONWAY,
            edges: Edges::Wrap,
            generation: 0,
            population: 0,
        }
    }

    pub fn width(&self) -> u32 {
        self.width
    }

    pub fn height(&self) -> u32 {
        self.height
    }

    pub fn generation(&self) -> u64 {
        self.generation
    }

    pub fn population(&self) -> u32 {
        self.population
    }

    pub fn cells(&self) -> &[u8] {
        &self.cells
    }

    #[inline]
    fn index(&self, x: u32, y: u32) -> usize {
        (y as usize) * (self.width as usize) + (x as usize)
    }

    pub fn get(&self, x: u32, y: u32) -> bool {
        x < self.width && y < self.height && self.cells[self.index(x, y)] != 0
    }

    /// Sets a cell. Coordinates outside the grid are ignored.
    pub fn set(&mut self, x: u32, y: u32, alive: bool) {
        if x >= self.width || y >= self.height {
            return;
        }
        let i = self.index(x, y);
        let was = self.cells[i] != 0;
        if was != alive {
            self.cells[i] = alive as u8;
            if alive {
                self.population += 1;
            } else {
                self.population -= 1;
            }
        }
    }

    /// Flips a cell and returns its new state.
    pub fn toggle(&mut self, x: u32, y: u32) -> bool {
        let alive = !self.get(x, y);
        self.set(x, y, alive);
        alive
    }

    /// Kills every cell and resets the generation counter.
    pub fn clear(&mut self) {
        self.cells.fill(0);
        self.population = 0;
        self.generation = 0;
    }

    /// Changes the grid size, keeping the top-left region of the current pattern.
    pub fn resize(&mut self, width: u32, height: u32) {
        let width = width.max(1);
        let height = height.max(1);
        let mut cells = vec![0u8; (width as usize) * (height as usize)];
        let copy_w = width.min(self.width) as usize;
        for y in 0..height.min(self.height) as usize {
            let src = y * self.width as usize;
            let dst = y * width as usize;
            cells[dst..dst + copy_w].copy_from_slice(&self.cells[src..src + copy_w]);
        }
        self.width = width;
        self.height = height;
        self.next = vec![0; cells.len()];
        self.cells = cells;
        self.recount();
    }

    /// Fills the grid randomly. `density` is the chance (0..=1) that a cell starts alive.
    /// The same seed always gives the same grid.
    pub fn randomize(&mut self, seed: u64, density: f64) {
        let threshold = (density.clamp(0.0, 1.0) * u32::MAX as f64) as u32;
        // SplitMix64: tiny, fast, and good enough for seeding a grid.
        let mut state = seed;
        let mut next = || {
            state = state.wrapping_add(0x9E37_79B9_7F4A_7C15);
            let mut z = state;
            z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
            z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
            ((z ^ (z >> 31)) >> 32) as u32
        };
        for cell in self.cells.iter_mut() {
            *cell = (next() < threshold) as u8;
        }
        self.generation = 0;
        self.recount();
    }

    fn recount(&mut self) {
        self.population = self.cells.iter().map(|&c| c as u32).sum();
    }

    /// Advances one generation.
    pub fn step(&mut self) {
        let w = self.width as usize;
        let h = self.height as usize;
        let wrap = self.edges == Edges::Wrap;
        let rule = self.rule;
        let cells = &self.cells;
        let next = &mut self.next;
        let mut population = 0u32;

        for y in 0..h {
            // Row offsets above and below; `None` means "outside, always dead".
            let up = if y > 0 {
                Some((y - 1) * w)
            } else if wrap {
                Some((h - 1) * w)
            } else {
                None
            };
            let down = if y + 1 < h {
                Some((y + 1) * w)
            } else if wrap {
                Some(0)
            } else {
                None
            };
            let row = y * w;

            for x in 0..w {
                let left = if x > 0 {
                    Some(x - 1)
                } else if wrap {
                    Some(w - 1)
                } else {
                    None
                };
                let right = if x + 1 < w {
                    Some(x + 1)
                } else if wrap {
                    Some(0)
                } else {
                    None
                };

                let at = |r: Option<usize>, c: Option<usize>| -> u8 {
                    match (r, c) {
                        (Some(r), Some(c)) => cells[r + c],
                        _ => 0,
                    }
                };

                // On tiny wrapped grids (width or height < 3) a neighbour can be counted
                // more than once; that matches how a torus of that size behaves.
                let n = at(up, left)
                    + at(up, Some(x))
                    + at(up, right)
                    + at(Some(row), left)
                    + at(Some(row), right)
                    + at(down, left)
                    + at(down, Some(x))
                    + at(down, right);

                let alive = rule.next_state(cells[row + x] != 0, n);
                next[row + x] = alive as u8;
                population += alive as u32;
            }
        }

        std::mem::swap(&mut self.cells, &mut self.next);
        self.population = population;
        self.generation += 1;
    }

    /// Advances `n` generations.
    pub fn step_n(&mut self, n: u32) {
        for _ in 0..n {
            self.step();
        }
    }

    /// Smallest rectangle around every live cell, or `None` for an empty grid.
    pub fn bounds(&self) -> Option<Bounds> {
        if self.population == 0 {
            return None;
        }
        let w = self.width as usize;
        let (mut min_x, mut min_y, mut max_x, mut max_y) = (usize::MAX, usize::MAX, 0, 0);
        for (i, &c) in self.cells.iter().enumerate() {
            if c != 0 {
                let (x, y) = (i % w, i / w);
                min_x = min_x.min(x);
                max_x = max_x.max(x);
                min_y = min_y.min(y);
                max_y = max_y.max(y);
            }
        }
        Some(Bounds {
            x: min_x as u32,
            y: min_y as u32,
            width: (max_x - min_x + 1) as u32,
            height: (max_y - min_y + 1) as u32,
        })
    }

    /// Coordinates of every live cell, as `(x, y)` pairs in row-major order.
    pub fn live_cells(&self) -> Vec<(u32, u32)> {
        let w = self.width as usize;
        self.cells
            .iter()
            .enumerate()
            .filter(|(_, &c)| c != 0)
            .map(|(i, _)| ((i % w) as u32, (i / w) as u32))
            .collect()
    }

    /// Replaces every cell from a row-major buffer (1 = alive) and sets the generation
    /// counter, e.g. to rewind to a saved state. The buffer must be `width * height` long.
    pub fn restore(&mut self, cells: &[u8], generation: u64) -> Result<(), String> {
        if cells.len() != self.cells.len() {
            return Err(format!(
                "expected {} cells for a {}x{} grid, got {}",
                self.cells.len(),
                self.width,
                self.height,
                cells.len()
            ));
        }
        for (dst, &src) in self.cells.iter_mut().zip(cells) {
            *dst = (src != 0) as u8;
        }
        self.generation = generation;
        self.recount();
        Ok(())
    }

    /// A fingerprint of the pattern's shape, ignoring where it sits on the grid, plus its
    /// bounding box. When the shape repeats at a different position, it is a spaceship.
    /// `None` for an empty grid.
    pub fn shape_hash(&self) -> Option<(u64, Bounds)> {
        let b = self.bounds()?;
        let mut hash: u64 = 0xcbf2_9ce4_8422_2325;
        let mut mix = |v: u64| {
            hash ^= v;
            hash = hash.wrapping_mul(0x0100_0000_01b3);
        };
        mix(b.width as u64);
        mix(b.height as u64);
        let w = self.width as usize;
        for y in b.y..b.y + b.height {
            let row = y as usize * w;
            for x in b.x..b.x + b.width {
                mix(self.cells[row + x as usize] as u64);
            }
        }
        Some((hash, b))
    }

    /// A 64-bit fingerprint of the live cells, for spotting repeated states (oscillators,
    /// still lifes) without storing whole grids. Equal grids always hash equal.
    pub fn state_hash(&self) -> u64 {
        // FNV-1a over the bytes, which is deterministic across platforms.
        let mut hash: u64 = 0xcbf2_9ce4_8422_2325;
        for &c in &self.cells {
            hash ^= c as u64;
            hash = hash.wrapping_mul(0x0100_0000_01b3);
        }
        hash
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn grid_with(width: u32, height: u32, cells: &[(u32, u32)]) -> Grid {
        let mut g = Grid::new(width, height);
        for &(x, y) in cells {
            g.set(x, y, true);
        }
        g
    }

    fn sorted(mut v: Vec<(u32, u32)>) -> Vec<(u32, u32)> {
        v.sort_by_key(|&(x, y)| (y, x));
        v
    }

    #[test]
    fn block_is_a_still_life() {
        let block = [(1, 1), (2, 1), (1, 2), (2, 2)];
        let mut g = grid_with(4, 4, &block);
        g.step_n(5);
        assert_eq!(g.live_cells(), sorted(block.to_vec()));
        assert_eq!(g.population(), 4);
        assert_eq!(g.generation(), 5);
    }

    #[test]
    fn blinker_oscillates_with_period_two() {
        let horizontal = [(1, 2), (2, 2), (3, 2)];
        let vertical = [(2, 1), (2, 2), (2, 3)];
        let mut g = grid_with(5, 5, &horizontal);
        let start = g.state_hash();

        g.step();
        assert_eq!(g.live_cells(), sorted(vertical.to_vec()));
        assert_ne!(g.state_hash(), start);

        g.step();
        assert_eq!(g.live_cells(), sorted(horizontal.to_vec()));
        assert_eq!(g.state_hash(), start);
    }

    #[test]
    fn glider_moves_one_cell_diagonally_every_four_generations() {
        let glider = [(1, 0), (2, 1), (0, 2), (1, 2), (2, 2)];
        let mut g = grid_with(10, 10, &glider);
        g.step_n(4);
        let moved: Vec<_> = glider.iter().map(|&(x, y)| (x + 1, y + 1)).collect();
        assert_eq!(g.live_cells(), sorted(moved));
        assert_eq!(g.population(), 5);
    }

    #[test]
    fn glider_wraps_around_a_torus() {
        let glider = [(1, 0), (2, 1), (0, 2), (1, 2), (2, 2)];
        let mut g = grid_with(8, 8, &glider);
        // A glider travels one cell per 4 generations, so 8*4 brings it home on an 8x8 torus.
        g.step_n(32);
        assert_eq!(g.live_cells(), sorted(glider.to_vec()));
    }

    #[test]
    fn dead_edges_destroy_a_glider_that_hits_them() {
        let glider = [(1, 0), (2, 1), (0, 2), (1, 2), (2, 2)];
        let mut g = grid_with(8, 8, &glider);
        g.edges = Edges::Dead;
        g.step_n(40);
        // It becomes a block in the corner instead of coming back.
        assert_ne!(g.live_cells(), sorted(glider.to_vec()));
    }

    #[test]
    fn lone_cell_dies() {
        let mut g = grid_with(3, 3, &[(1, 1)]);
        g.step();
        assert_eq!(g.population(), 0);
    }

    #[test]
    fn set_and_toggle_keep_population_in_sync() {
        let mut g = Grid::new(4, 4);
        g.set(0, 0, true);
        g.set(0, 0, true);
        assert_eq!(g.population(), 1);
        assert!(!g.toggle(0, 0));
        assert_eq!(g.population(), 0);
        g.set(99, 99, true); // out of range: ignored
        assert_eq!(g.population(), 0);
    }

    #[test]
    fn bounds_cover_live_cells() {
        let g = grid_with(10, 10, &[(2, 3), (5, 7)]);
        assert_eq!(
            g.bounds(),
            Some(Bounds {
                x: 2,
                y: 3,
                width: 4,
                height: 5
            })
        );
        assert_eq!(Grid::new(3, 3).bounds(), None);
    }

    #[test]
    fn resize_keeps_top_left() {
        let mut g = grid_with(4, 4, &[(0, 0), (3, 3)]);
        g.resize(2, 2);
        assert_eq!(g.live_cells(), vec![(0, 0)]);
        g.resize(5, 5);
        assert_eq!(g.live_cells(), vec![(0, 0)]);
        assert_eq!(g.population(), 1);
    }

    #[test]
    fn randomize_is_deterministic() {
        let mut a = Grid::new(32, 32);
        let mut b = Grid::new(32, 32);
        a.randomize(42, 0.3);
        b.randomize(42, 0.3);
        assert_eq!(a.cells(), b.cells());
        let p = a.population();
        assert!(p > 200 && p < 420, "population {p} far from 30% of 1024");
    }

    #[test]
    fn restore_rewinds_state() {
        let glider = [(1, 0), (2, 1), (0, 2), (1, 2), (2, 2)];
        let mut g = grid_with(10, 10, &glider);
        let saved = g.cells().to_vec();
        g.step_n(7);
        g.restore(&saved, 0).unwrap();
        assert_eq!(g.generation(), 0);
        assert_eq!(g.live_cells(), sorted(glider.to_vec()));
        assert_eq!(g.population(), 5);
        assert!(g.restore(&[0; 3], 0).is_err());
    }

    #[test]
    fn shape_hash_ignores_position() {
        let glider = [(1, 0), (2, 1), (0, 2), (1, 2), (2, 2)];
        let mut g = grid_with(12, 12, &glider);
        let (start, b0) = g.shape_hash().unwrap();
        g.step();
        assert_ne!(g.shape_hash().unwrap().0, start);
        g.step_n(3);
        let (later, b1) = g.shape_hash().unwrap();
        assert_eq!(later, start);
        assert_eq!((b1.x - b0.x, b1.y - b0.y), (1, 1));
        assert_eq!(Grid::new(4, 4).shape_hash(), None);
    }

    #[test]
    fn highlife_rule_replicator_differs_from_conway() {
        // In HighLife (B36/S23) six neighbours cause a birth; in Conway they don't.
        let ring = [(0, 0), (1, 0), (2, 0), (0, 2), (1, 2), (2, 2)];
        let mut conway = grid_with(5, 5, &ring);
        conway.edges = Edges::Dead;
        let mut high = conway.clone();
        high.rule = Rule::parse("B36/S23").unwrap();
        // Cell (1,1) has exactly six neighbours.
        conway.step();
        high.step();
        assert!(!conway.get(1, 1));
        assert!(high.get(1, 1));
    }
}
