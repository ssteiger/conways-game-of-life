# Conway's Game of Life

A web app for exploring and managing [Conway's Game of Life](https://en.wikipedia.org/wiki/Conway%27s_Game_of_Life). Draw or load a pattern, run it, step and rewind through its generations, and see what it is doing. Save your experiments next to a shared library of classic patterns.

The simulation engine is Rust compiled to WebAssembly and runs entirely in the browser. Patterns and accounts live in Supabase.

## Features

- **Simulator** (`/simulator`): a canvas grid you can draw on, zoom and pan. Play, pause, step forward and back, up to 120 generations per second.
- **Rewind:** a timeline slider, or click the population chart, to jump to any recent generation. Editing while rewound starts a new branch from that point.
- **Behaviour detection:** spots still lifes, oscillators and their period, spaceships with speed and direction (for example "c/4 diagonal ↘"), and patterns that die out.
- **Rules and grids:** Conway (B3/S23), HighLife, Seeds, Day & Night and Life without death; four grid sizes; wrapping or solid edges.
- **Pattern library:** 15 classics (glider, spaceships, pulsar, pentadecathlon, Gosper glider gun, methuselahs, still lifes), plus your own saved patterns with names, kinds and notes.
- **RLE import and export**, the format [LifeWiki](https://conwaylife.com/wiki/) and Golly use, so you can paste patterns in and copy yours out.
- **Live sign-in artwork:** the login and sign-up screens run a Game of Life soup on the same engine.

Keyboard: Space plays and pauses, → steps forward, ← steps back, F fits the grid, D draws, H pans.

---

## How it fits together

| Part | Where | What it does |
| --- | --- | --- |
| Engine | [apps/life-engine](apps/life-engine) | Rust crate built with wasm-pack. Grid stepping for any B/S rule, RLE parse/encode, state and shape fingerprints, restore for rewinding. The web app imports the built package from `pkg/`. See its [README](apps/life-engine/README.md). |
| Simulator page | [apps/web/src/routes/\_authenticated/\_app/simulator](apps/web/src/routes/_authenticated/_app/simulator) | `lifeSession.ts` wraps the engine (play loop, history, rewind keyframes, behaviour detection); `LifeCanvas.tsx` draws and edits; `PatternLibrary.tsx` and `patternsApi.ts` load and save patterns. |
| Database | [apps/supabase/migrations](apps/supabase/migrations), [packages/db-drizzle/src/schema.ts](packages/db-drizzle/src/schema.ts) | The `patterns` table. Rows without an owner are the shared library (seeded by the migration); the rest belong to one user. Row level security mirrors that. |
| Sign-in | [apps/web/src/routes/auth](apps/web/src/routes/auth) | Supabase magic link, one-time code and GitHub sign-in. |

[PRODUCT.md](PRODUCT.md) describes who the app is for and the principles behind it.

### Stack

TanStack Start (React 19, file routes, server functions) · Drizzle ORM on Postgres · Supabase (database and auth) · shadcn/ui with Tailwind v4 · Rust and wasm-bindgen · Bun workspaces and Turborepo · Biome and ESLint.

Server functions live next to the components that use them, and the Drizzle schema is the source of truth for table types (no generated Supabase types).

---

## Repository layout

```text
conways-game-of-life/
├── apps/
│   ├── life-engine/ Rust Game of Life engine, built to WebAssembly (pkg/).
│   ├── web/         TanStack Start app: simulator, sign-in, settings.
│   ├── my-app/      Standalone tsx script reusing the Drizzle package
│   │                (example for workers or cron jobs).
│   └── supabase/    Local Supabase config, email templates, migrations.
├── packages/
│   ├── db-drizzle/  Drizzle schema and the `postgres_db` client.
│   ├── ui/          shadcn/ui components, the app layout, theme.css.
│   ├── tsconfig/    Shared tsconfigs.
│   └── biome-config/ Shared Biome rules.
├── .claude/         The impeccable design skill and its agents.
├── PRODUCT.md       Product brief.
└── turbo.json, package.json, bun.lock
```

---

## Running locally

### Prerequisites

- **Node 20.18.0** - pinned in [.nvmrc](.nvmrc). `nvm use` will switch you.
- **Bun ≥ 1.2** - `curl -fsSL https://bun.sh/install | bash`
- **Supabase CLI** - `brew install supabase/tap/supabase` (the CLI is also installed as a dev dependency in this repo for the `npx supabase` invocations).
- **Docker Desktop** running - Supabase's local stack runs in containers.

### First-time setup

```bash
# 1. Pin Node and install deps
nvm use
bun install

# 2. That's it. `bun run dev` is the one-shot bootstrap (and reload) command.
bun run dev
```

`bun run dev` runs five idempotent steps in order, each individually scriptable:

1. `env:check` -- copies `.env.example` to `.env` for each app/package that doesn't already have one.
2. `dev:db` -- boots the Supabase containers (Postgres, GoTrue, Studio, Inbucket, ...).
3. `env:sync` -- reads `supabase status -o env` from the running stack and splices the freshly-generated `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, S3 keys, and JWT secret into every local `.env`. **Safety guard**: any `.env` whose `SUPABASE_API_URL` or `SUPABASE_DB_URL` points at a non-local host is skipped, so this can never clobber prod credentials.
4. `db:migrate` -- applies any new SQL migrations under `apps/supabase/migrations/`. No-op when nothing has changed.
5. `turbo run dev --parallel` -- boots all workspace `dev` scripts (web + my-app).

The migrations create the `patterns` table and seed the shared library, so the simulator's pattern panel fills in on first run.

### Day-to-day

```bash
# Same five steps as the bootstrap above, all idempotent.
bun run dev
```

Or run individual services:

```bash
bun run dev:db        # Supabase stack only
bun run env:check     # Create any missing .env from its .env.example
bun run env:sync      # Pull anon/service-role/S3 keys from `supabase status` into the local .env files
bun run db:migrate    # Apply any new migrations (no-op when already applied)
bun run db:reset      # DESTRUCTIVE - drop the local DB and re-apply migrations
bun run dev:web       # TanStack Start app at http://127.0.0.1:3000
bun run dev:my-app    # tsx watcher for the standalone script
```

Useful local URLs while `dev:db` is running:

| Service | URL |
| --- | --- |
| Web app (opens the simulator after sign-in) | <http://127.0.0.1:3000> |
| Supabase Studio (DB UI) | <http://127.0.0.1:54623/project/default> |
| Supabase API | <http://127.0.0.1:54621> |
| Inbucket (catches outgoing emails, including magic-link OTPs) | <http://127.0.0.1:54624> |

> The Supabase ports are defined in [apps/supabase/config.toml](apps/supabase/config.toml) (`54621` API, `54622` DB, `54623` Studio, `54624` Inbucket). If you have an older local `.env` referencing `543xx` ports, refresh it from the corresponding `.env.example`.

### Building the engine

The compiled engine is checked in under `apps/life-engine/pkg/`, so the web app runs without a Rust toolchain. After changing the Rust code, rebuild it:

```bash
rustup target add wasm32-unknown-unknown   # once
cargo install wasm-pack                    # once
cd apps/life-engine
cargo test        # engine unit tests
bun run build     # wasm-pack build into pkg/
```

### Tests

```bash
cd apps/life-engine && cargo test   # Rust engine
cd apps/web && bun test             # simulator session: rewind, behaviour detection
```

### Checks

```bash
bun run typecheck     # tsc --noEmit on every workspace
bun run lint          # biome check on every workspace
bun run format        # biome format --write on every workspace
```

ESLint also runs on `apps/web` if you call it directly (`cd apps/web && bunx eslint src`).

---

## Working on the app

### Design

- **Theme:** [packages/ui/src/styles/theme.css](packages/ui/src/styles/theme.css) holds the palette: cool near-white and near-black greys with one indigo `--brand` accent for "you are here" places (the active page, checked controls, the caret). Hairline borders separate surfaces rather than shadows. Both themes are first-class.
- **Type:** [apps/web/src/lib/styles/app.css](apps/web/src/lib/styles/app.css) self-hosts Inter (variable, with optical sizes) for the interface and Geist Mono for code, on a dense scale: 15px for reading, 13px for interface text.
- **Preferences:** theme, text size and motion are set on Settings → General and applied to `<html>` before the first paint, so nothing flashes.
- **Pages:** start a page with `PageHeader`, show empty data with `EmptyState`, and wrap a part that may fail in `SectionBoundary`, all from [PageChrome.tsx](apps/web/src/lib/components/PageChrome.tsx).

The impeccable skill in `.claude/skills/impeccable` gives coding agents a design playbook (shape, critique, audit, polish, and more). It reads [PRODUCT.md](PRODUCT.md) first, so keep that up to date as the product changes. Its launcher downloads its binary on first run.

### Authentication

All auth server functions live in [apps/web/src/lib/auth/server.ts](apps/web/src/lib/auth/server.ts): `loginFn` (magic link), `verifyCodeFn` (OTP), `oauthFn` (GitHub), `logoutFn`, and `getCurrentUser`. The root route ([apps/web/src/routes/\_\_root.tsx](apps/web/src/routes/__root.tsx)) calls `getCurrentUser` once per navigation, caches it in React Query under `['user']` with a 30s stale window, and exposes `context.user` to every route. The `_authenticated` route segment ([apps/web/src/routes/\_authenticated.tsx](apps/web/src/routes/_authenticated.tsx)) redirects to `/auth/login` if `context.user` is null.

Login / verify / logout mutations all invalidate `['user']` on success so a fresh session is picked up immediately.

### Drizzle as source of truth

- Edit [packages/db-drizzle/src/schema.ts](packages/db-drizzle/src/schema.ts) to add or change tables.
- Write the matching SQL change in `apps/supabase/migrations/<timestamp>_<name>.sql` (Supabase applies it via `supabase migration up`).
- Re-export anything you need in [packages/db-drizzle/src/types.ts](packages/db-drizzle/src/types.ts) (`InferSelectModel`, `InferInsertModel`).

If you'd rather have drizzle-kit produce the SQL for you, run `npx drizzle-kit generate` from `packages/db-drizzle` after editing the schema; it'll write into `packages/db-drizzle/drizzle/`.

---

## Recipes

### Adding a screen + query

1. Create the file route under `apps/web/src/routes/...` (TanStack Router file conventions: `index.tsx`, `_authenticated.tsx` for layout segments, `-components/` for route-private components).
2. In the same file, define a `createServerFn({ method: 'GET' }).handler(async () => …)` that calls `requireSignedInUser()` and then uses `postgres_db` + `schema.*` from `@conways-game-of-life/db-drizzle`.
3. Call it from `useQuery` (or `useMutation` for writes). Errors thrown server-side surface in React Query's `error`.
4. Add the page to the sidebar in [\_app.tsx](apps/web/src/routes/_authenticated/_app.tsx) and to `PAGES` in [lib/search/model.ts](apps/web/src/lib/search/model.ts) so the header search finds it.

### Adding a table

1. Add the `pgTable(...)` definition to [packages/db-drizzle/src/schema.ts](packages/db-drizzle/src/schema.ts).
2. Write the SQL in a new `apps/supabase/migrations/<UTC-timestamp>_<name>.sql`. The filename prefix (`YYYYMMDDHHMMSS_…`) is what Supabase orders by; copy the format of the existing migration. **Editing a migration after it's been applied won't re-run it** - always create a new file for changes.
3. `bun run db:migrate` (or just `bun run dev`, which chains migrate before starting the apps).
4. (Optional) `cd packages/db-drizzle && npx drizzle-kit generate` to have drizzle-kit produce the migration for you - but commit only one version.

If you ever get stuck because a local migration was applied with stale content, `bun run db:reset` will wipe the local DB and re-apply everything.

### Adding a shadcn component

```bash
cd packages/ui
bunx shadcn@latest add <component-name>
```

It writes into `packages/ui/src/components/ui/`. Rename the file to PascalCase (`toggle-group.tsx` → `ToggleGroup.tsx`) and export it from [packages/ui/src/components/ui/index.ts](packages/ui/src/components/ui/index.ts).

### Editing the sign-in and sign-up emails

The emails are React Email components in [apps/supabase/emails/](apps/supabase/emails): `MagicLink.tsx` (sign-in) and `Confirmation.tsx` (sign-up), sharing `EmailLayout` and `styles.ts`. Supabase only sends static HTML, so render them after a change and restart the stack:

```bash
cd apps/supabase
bun run emails:build    # writes templates/magic-link.html and templates/confirmation.html
npx supabase stop && npx supabase start
```

Supabase's `{{ .Token }}` and `{{ .ConfirmationURL }}` placeholders pass through the render unchanged. Subjects live in [apps/supabase/config.toml](apps/supabase/config.toml).

### Adding a new app or package

1. Create the folder under `apps/` or `packages/` with a `package.json` named `@conways-game-of-life/<name>` and `"private": true`.
2. `extends` the shared configs:

   ```jsonc
   // tsconfig.json
   { "extends": "../../packages/tsconfig/base.json" /* or react.json */ }
   ```

   ```jsonc
   // biome.json
   { "extends": ["../../packages/biome-config/biome.json"] }
   ```

3. Run `bun install` at the repo root to wire up the workspace symlinks.

### Auth flow

```text
visitor ──► /auth/login ──► loginFn (magic link emailed via Inbucket)
                       └─► verifyCodeFn (OTP) ──► invalidate ['user']
                                                └─► redirect to /
authenticated ──► /_authenticated/* (guarded by context.user)
                                  └─► getCurrentUser cached 30s in ['user']
logout ──► logoutFn ──► invalidate ['user'] ──► redirect to /auth/login
```

---

## Packages used

- [tanstack/start](https://tanstack.com/start/latest) · [tanstack/react-router](https://tanstack.com/router/latest) · [tanstack/react-query](https://tanstack.com/query/latest)
- [drizzle-orm](https://orm.drizzle.team) · [postgres-js](https://github.com/porsager/postgres)
- [supabase](https://supabase.com) (DB + auth via `@supabase/ssr`)
- [shadcn/ui](https://ui.shadcn.com/docs/components) · [tailwindcss v4](https://tailwindcss.com) · [lucide icons](https://lucide.dev) · [sonner](https://sonner.emilkowal.ski/)
- [rust](https://www.rust-lang.org) · [wasm-bindgen](https://rustwasm.github.io/wasm-bindgen/) · [wasm-pack](https://rustwasm.github.io/wasm-pack/)
- [biome](https://biomejs.dev) · [eslint](https://eslint.org) · [turborepo](https://turbo.build) · [bun](https://bun.sh)

## License

MIT - see [LICENSE](LICENSE).
