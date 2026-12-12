-- Game of Life patterns for the simulator. Rows with a null owner_id are the
-- shared pattern library; all other rows belong to one user. Mirrors
-- `patterns` in packages/db-drizzle/src/schema.ts.
create table if not exists public.patterns (
  id uuid not null default gen_random_uuid(),
  owner_id uuid null references auth.users (id) on delete cascade,
  slug text null,
  name text not null,
  description text null,
  kind text not null default 'Other',
  rle text not null,
  rule text not null default 'B3/S23',
  width integer not null,
  height integer not null,
  population integer not null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  constraint patterns_pkey primary key (id),
  constraint patterns_slug_key unique (slug),
  constraint patterns_name_length check (char_length(name) between 1 and 120),
  constraint patterns_rle_length check (char_length(rle) <= 1000000)
);

create index if not exists patterns_owner_id_idx on public.patterns (owner_id);

-- The web app talks to Postgres directly and filters by user itself; row level
-- security keeps the same rules for anything that uses the Supabase API.
alter table public.patterns enable row level security;

drop policy if exists "patterns are readable when shared or owned" on public.patterns;
create policy "patterns are readable when shared or owned"
  on public.patterns for select to authenticated
  using (owner_id is null or owner_id = auth.uid());

drop policy if exists "users manage their own patterns" on public.patterns;
create policy "users manage their own patterns"
  on public.patterns for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- The shared library. Generated from
-- apps/web/src/routes/_authenticated/_app/simulator/-components/builtinPatterns.ts.
insert into public.patterns (slug, name, kind, description, rle, rule, width, height, population)
values
  ('glider', 'Glider', 'Spaceship', 'The smallest spaceship. Moves one cell diagonally every 4 generations.', '#N Glider
x = 3, y = 3, rule = B3/S23
bo$2bo$3o!', 'B3/S23', 3, 3, 5),
  ('lwss', 'Lightweight spaceship', 'Spaceship', 'Travels horizontally at c/2.', '#N Lightweight spaceship
x = 5, y = 4, rule = B3/S23
bo2bo$o$o3bo$4o!', 'B3/S23', 5, 4, 9),
  ('blinker', 'Blinker', 'Oscillator', 'The smallest oscillator, period 2.', '#N Blinker
x = 3, y = 1, rule = B3/S23
3o!', 'B3/S23', 3, 1, 3),
  ('pulsar', 'Pulsar', 'Oscillator', 'A period 3 oscillator with fourfold symmetry.', '#N Pulsar
x = 13, y = 13, rule = B3/S23
2b3o3b3o2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2$2b3o3b3o$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!', 'B3/S23', 13, 13, 48),
  ('pentadecathlon', 'Pentadecathlon', 'Oscillator', 'A period 15 oscillator.', '#N Pentadecathlon
x = 10, y = 3, rule = B3/S23
2bo4bo$2ob4ob2o$2bo4bo!', 'B3/S23', 10, 3, 12),
  ('gosper-glider-gun', 'Gosper glider gun', 'Gun', 'The first known gun. Fires a glider every 30 generations.', '#N Gosper glider gun
x = 36, y = 9, rule = B3/S23
24bo$22bobo$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o$2o8bo3bob2o4bobo$10bo5bo7bo$11bo3bo$12b2o!', 'B3/S23', 36, 9, 36),
  ('r-pentomino', 'R-pentomino', 'Methuselah', 'Five cells that take 1,103 generations to settle.', '#N R-pentomino
x = 3, y = 3, rule = B3/S23
b2o$2o$bo!', 'B3/S23', 3, 3, 5),
  ('acorn', 'Acorn', 'Methuselah', 'Seven cells that grow for 5,206 generations.', '#N Acorn
x = 7, y = 3, rule = B3/S23
bo$3bo$2o2b3o!', 'B3/S23', 7, 3, 7),
  ('diehard', 'Diehard', 'Methuselah', 'Vanishes completely after 130 generations.', '#N Diehard
x = 8, y = 3, rule = B3/S23
6bo$2o$bo3b3o!', 'B3/S23', 8, 3, 7),
  ('block', 'Block', 'Still life', 'The simplest still life: four cells that never change.', '#N Block
x = 2, y = 2, rule = B3/S23
2o$2o!', 'B3/S23', 2, 2, 4),
  ('beehive', 'Beehive', 'Still life', 'The most common still life after the block.', '#N Beehive
x = 4, y = 3, rule = B3/S23
b2o$o2bo$b2o!', 'B3/S23', 4, 3, 6),
  ('loaf', 'Loaf', 'Still life', 'A seven-cell still life.', '#N Loaf
x = 4, y = 4, rule = B3/S23
b2o$o2bo$bobo$2bo!', 'B3/S23', 4, 4, 7),
  ('toad', 'Toad', 'Oscillator', 'A period 2 oscillator made of two offset rows.', '#N Toad
x = 4, y = 2, rule = B3/S23
b3o$3o!', 'B3/S23', 4, 2, 6),
  ('beacon', 'Beacon', 'Oscillator', 'Two blocks that blink at their touching corners, period 2.', '#N Beacon
x = 4, y = 4, rule = B3/S23
2o$2o$2b2o$2b2o!', 'B3/S23', 4, 4, 8),
  ('mwss', 'Middleweight spaceship', 'Spaceship', 'A slightly larger c/2 orthogonal spaceship.', '#N Middleweight spaceship
x = 6, y = 5, rule = B3/S23
3bo$bo3bo$o$o4bo$5o!', 'B3/S23', 6, 5, 11)

on conflict (slug) do update set
  name = excluded.name,
  kind = excluded.kind,
  description = excluded.description,
  rle = excluded.rle,
  rule = excluded.rule,
  width = excluded.width,
  height = excluded.height,
  population = excluded.population,
  updated_at = now();
