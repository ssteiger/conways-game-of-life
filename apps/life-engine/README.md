# life-engine

Conway's Game of Life engine in Rust, compiled to WebAssembly for the web app.

- `src/grid.rs`: the simulation (fixed-size grid, wrapping or dead edges, population, bounds, state hash)
- `src/rule.rs`: Life-like rules in B/S notation (`B3/S23` Conway, `B36/S23` HighLife, …)
- `src/rle.rs`: RLE import/export, the format LifeWiki and Golly use
- `src/lib.rs`: the `Universe` class and `parse_rle` exported to JavaScript

## Commands

```sh
cargo test        # native unit tests
bun run build     # wasm-pack build --release --target web --out-dir pkg
```

Building needs the WebAssembly target and wasm-pack once:

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-pack
```

## Using it from the web app

```ts
import init, { Universe } from "@vibe-coding-boilerplate/life-engine";

const wasm = await init();
const u = new Universe(128, 96);
u.load_rle_centered("#N Glider\nx = 3, y = 3, rule = B3/S23\nbob$2bo$3o!");
u.tick(1);

// Zero-copy view of the cells, 1 = alive. Re-create it after resize().
const cells = new Uint8Array(wasm.memory.buffer, u.cells_ptr(), u.width * u.height);
```

Performance: a 1024×1024 grid steps at roughly 5 ms per generation.
