# Product

<!-- impeccable:product-schema 1 -->

<!--
Written from Sören's answers in the planning thread (Dec 2026): audience,
feature list, platform and stack. Items marked "Open" were not decided there.
-->

## Platform

web

## Users

- **Hobbyists exploring Conway's Game of Life patterns.** They want to load known patterns, poke at them, and see what they do.
- **The owner's own experiments.** Trying rule variants, drawing and saving work-in-progress patterns, and coming back to them later.

## Product Purpose

An app for understanding and managing Conway's Game of Life. It lets people draw or load a pattern, run it, step and rewind through its generations, and see what it is doing (population over time, still life, oscillator period, spaceship speed). It also keeps a shared library of classic patterns and each user's own saved patterns.

Success: someone can go from "what does this pattern do?" to an answer, and save what they find, without leaving the page.

## Positioning

The simulation engine is Rust compiled to WebAssembly and runs entirely in the browser, so stepping and rewinding feel instant. Analysis (period and spaceship detection) is built in, not left to the user to eyeball.

## Operating Context

- Patterns move in and out as RLE, the format LifeWiki and Golly use, so users can paste patterns from those sources and copy theirs back out.
- Users sign in (Supabase auth) to see the library and save patterns.

## Capabilities and Constraints

- **Engine** (`apps/life-engine`): Rust crate built with wasm-pack. Fixed-size grid with wrapping or dead edges, any Life-like B/S rule (Conway B3/S23 by default), RLE import/export, state and shape fingerprints for analysis, restore for rewinding.
- **Simulator** (`apps/web`, route `/simulator`): draw/erase, zoom/pan, play/pause/step/step back, speed up to 120 generations per second, timeline rewind, population chart, behaviour detection, rule and grid-size choice.
- **Patterns** (`public.patterns` in Supabase, Drizzle schema in `packages/db-drizzle`): a shared library (rows with no owner, seeded by migration) plus per-user patterns, protected by row level security.
- Rewind depth depends on grid size: the session keeps grid copies within a fixed memory budget (about 48 MB).
- Open: whether patterns can be shared publicly or between users; whether there is an unbounded ("infinite") grid mode; deployment target.

## Evidence on Hand

- The 15 classic patterns in the library (glider, spaceships, oscillators, the Gosper glider gun, methuselahs, still lifes) are well-known public-domain Life patterns; their RLE lives in `apps/web/src/routes/_authenticated/_app/simulator/-components/builtinPatterns.ts`.
- No users, testimonials or usage data exist yet. Don't invent any.

## Product Principles

1. **Instant feedback.** Every step, edit and rewind should feel immediate; heavy work stays in the WASM engine.
2. **Explain, don't just animate.** Surface what the pattern is doing (period, speed, growth) alongside the grid.
3. **Open formats.** RLE in and out, so patterns are never locked into the app.
4. **Experiments are worth keeping.** Saving, renaming and coming back to a pattern should be quick.
