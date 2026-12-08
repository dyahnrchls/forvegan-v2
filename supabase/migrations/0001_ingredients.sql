create table public.ingredients (
  id integer primary key,
  name text not null unique,
  category text not null check (category in ('vegan', 'not_vegan', 'both')),
  english text not null,
  note text not null default ''
);

-- AI answers are cached here, apart from the checked dataset, so a guess can
-- never be mistaken for a verified ingredient.
create table public.ingredient_guesses (
  name text primary key,
  category text not null check (category in ('vegan', 'not_vegan', 'both', 'unknown')),
  reason text not null,
  model text not null,
  created_at timestamptz not null default now()
);

-- Only the server (service role) touches these tables. RLS with no policies
-- blocks the public API keys.
alter table public.ingredients enable row level security;
alter table public.ingredient_guesses enable row level security;

grant select, insert, update, delete on public.ingredients, public.ingredient_guesses to service_role;
