//! Game of Life engine for the browser.
//!
//! The simulation lives in [`grid`], rules in [`rule`] and the RLE pattern format in [`rle`];
//! all three are plain Rust. This file is the thin WebAssembly layer the web app talks to.
//!
//! ```ts
//! import init, { Universe } from "@vibe-coding-boilerplate/life-engine";
//!
//! const wasm = await init();
//! const u = new Universe(128, 96);
//! u.load_rle("x = 3, y = 3\nbob$2bo$3o!", 10, 10);
//! u.tick(1);
//! // Zero-copy view of the cells (1 = alive), valid until the next resize:
//! const cells = new Uint8Array(wasm.memory.buffer, u.cells_ptr(), u.width * u.height);
//! ```

pub mod grid;
pub mod rle;
pub mod rule;

use grid::{Edges, Grid};
use rule::Rule;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub struct Universe {
    grid: Grid,
}

#[wasm_bindgen]
impl Universe {
    /// An empty, wrapping universe using Conway's rule (B3/S23).
    #[wasm_bindgen(constructor)]
    pub fn new(width: u32, height: u32) -> Universe {
        Universe {
            grid: Grid::new(width, height),
        }
    }

    #[wasm_bindgen(getter)]
    pub fn width(&self) -> u32 {
        self.grid.width()
    }

    #[wasm_bindgen(getter)]
    pub fn height(&self) -> u32 {
        self.grid.height()
    }

    /// Generations since the last clear, randomize or load (as a JS number).
    #[wasm_bindgen(getter)]
    pub fn generation(&self) -> f64 {
        self.grid.generation() as f64
    }

    #[wasm_bindgen(getter)]
    pub fn population(&self) -> u32 {
        self.grid.population()
    }

    /// The rule in B/S notation, e.g. "B3/S23".
    #[wasm_bindgen(getter)]
    pub fn rule(&self) -> String {
        self.grid.rule.to_string()
    }

    /// Sets the rule from B/S notation. Throws on an invalid rule.
    pub fn set_rule(&mut self, rule: &str) -> Result<(), JsError> {
        self.grid.rule = Rule::parse(rule).map_err(|e| JsError::new(&e))?;
        Ok(())
    }

    /// Whether the edges wrap around (torus) or are permanently dead.
    #[wasm_bindgen(getter)]
    pub fn wrap(&self) -> bool {
        self.grid.edges == Edges::Wrap
    }

    #[wasm_bindgen(setter)]
    pub fn set_wrap(&mut self, wrap: bool) {
        self.grid.edges = if wrap { Edges::Wrap } else { Edges::Dead };
    }

    /// Advances `n` generations (1 if omitted or 0).
    pub fn tick(&mut self, n: Option<u32>) {
        self.grid.step_n(n.unwrap_or(1).max(1));
    }

    pub fn get(&self, x: u32, y: u32) -> bool {
        self.grid.get(x, y)
    }

    pub fn set(&mut self, x: u32, y: u32, alive: bool) {
        self.grid.set(x, y, alive);
    }

    /// Flips a cell and returns its new state.
    pub fn toggle(&mut self, x: u32, y: u32) -> bool {
        self.grid.toggle(x, y)
    }

    pub fn clear(&mut self) {
        self.grid.clear();
    }

    /// Changes the size, keeping the top-left of the pattern. Invalidates any `cells_ptr` view.
    pub fn resize(&mut self, width: u32, height: u32) {
        self.grid.resize(width, height);
    }

    /// Fills the grid randomly; `density` is between 0 and 1. Same seed, same grid.
    pub fn randomize(&mut self, seed: u32, density: f64) {
        self.grid.randomize(seed as u64, density);
    }

    /// Pointer to the cells in WebAssembly memory: `width * height` bytes, row-major, 1 = alive.
    pub fn cells_ptr(&self) -> *const u8 {
        self.grid.cells().as_ptr()
    }

    /// A copy of the cells, for when a zero-copy view isn't convenient.
    pub fn cells(&self) -> Vec<u8> {
        self.grid.cells().to_vec()
    }

    /// Live cells as a flat `[x0, y0, x1, y1, …]` array.
    pub fn live_cells(&self) -> Vec<u32> {
        self.grid
            .live_cells()
            .into_iter()
            .flat_map(|(x, y)| [x, y])
            .collect()
    }

    /// Bounding box of live cells as `[x, y, width, height]`, or `undefined` when empty.
    pub fn bounds(&self) -> Option<Vec<u32>> {
        self.grid
            .bounds()
            .map(|b| vec![b.x, b.y, b.width, b.height])
    }

    /// Fingerprint of the current cells as a hex string. Equal states give equal hashes,
    /// which is enough to detect still lifes and oscillator periods.
    pub fn state_hash(&self) -> String {
        format!("{:016x}", self.grid.state_hash())
    }

    /// Replaces every cell from a `width * height` buffer (1 = alive) and sets the
    /// generation counter. Used to rewind to a saved state. Throws on a size mismatch.
    pub fn restore(&mut self, cells: &[u8], generation: f64) -> Result<(), JsError> {
        self.grid
            .restore(cells, generation.max(0.0) as u64)
            .map_err(|e| JsError::new(&e))
    }

    /// Fingerprint of the pattern's shape regardless of position, as a hex string, or
    /// `undefined` when empty. The same shape somewhere else means the pattern moved.
    pub fn shape_hash(&self) -> Option<String> {
        self.grid.shape_hash().map(|(h, _)| format!("{h:016x}"))
    }

    /// Stamps an RLE pattern with its top-left corner at (`x`, `y`), on top of what is there.
    /// If the pattern names a rule, the universe switches to it. Throws on invalid RLE.
    /// Returns the pattern's name, if it has one.
    pub fn load_rle(&mut self, rle: &str, x: u32, y: u32) -> Result<Option<String>, JsError> {
        let pattern = rle::parse(rle).map_err(|e| JsError::new(&e))?;
        if let Some(rule) = pattern.rule {
            self.grid.rule = rule;
        }
        for (px, py) in pattern.cells {
            self.grid.set(x + px, y + py, true);
        }
        Ok(pattern.name)
    }

    /// Like `load_rle`, but clears first and centres the pattern. Resets the generation count.
    pub fn load_rle_centered(&mut self, rle: &str) -> Result<Option<String>, JsError> {
        let pattern = rle::parse(rle).map_err(|e| JsError::new(&e))?;
        self.grid.clear();
        if let Some(rule) = pattern.rule {
            self.grid.rule = rule;
        }
        let ox = self.grid.width().saturating_sub(pattern.width) / 2;
        let oy = self.grid.height().saturating_sub(pattern.height) / 2;
        for (px, py) in pattern.cells {
            self.grid.set(ox + px, oy + py, true);
        }
        Ok(pattern.name)
    }

    /// Exports the live cells as RLE, cropped to their bounding box.
    pub fn to_rle(&self, name: Option<String>) -> String {
        rle::encode(&self.grid.live_cells(), self.grid.rule, name.as_deref())
    }
}

/// Parses an RLE pattern without loading it, returning `{ name, comments, width, height, rule, cells }`
/// where `cells` is a flat `[x0, y0, …]` array. Handy for previews in a pattern library.
#[wasm_bindgen]
pub fn parse_rle(rle: &str) -> Result<ParsedPattern, JsError> {
    let p = rle::parse(rle).map_err(|e| JsError::new(&e))?;
    Ok(ParsedPattern {
        name: p.name,
        comments: p.comments,
        width: p.width,
        height: p.height,
        rule: p.rule.map(|r| r.to_string()),
        cells: p.cells.into_iter().flat_map(|(x, y)| [x, y]).collect(),
    })
}

#[wasm_bindgen(getter_with_clone)]
pub struct ParsedPattern {
    pub name: Option<String>,
    pub comments: Vec<String>,
    pub width: u32,
    pub height: u32,
    pub rule: Option<String>,
    pub cells: Vec<u32>,
}
