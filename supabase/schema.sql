-- ════════════════════════════════════════════════════════════════════════════
-- DIVINE — Supabase schema + Row-Level Security (Sections 4, 5, 6)
-- Run in the Supabase SQL editor (or `supabase db push`).
-- ════════════════════════════════════════════════════════════════════════════

-- ── Profiles ──────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id                      uuid primary key references auth.users(id) on delete cascade,
  email                   text,
  subscription_status     text not null default 'free',     -- free | pro | trialing | past_due | canceled
  stripe_customer_id      text,
  stripe_subscription_id  text,
  predictions_used_today  int  not null default 0,
  predictions_reset_at    timestamptz default now(),
  created_at              timestamptz not null default now()
);

-- ── Watchlist ─────────────────────────────────────────────────────────────────
create table if not exists public.watchlist (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  ticker      text not null,
  created_at  timestamptz not null default now(),
  unique (user_id, ticker)
);

-- ── Prediction history ────────────────────────────────────────────────────────
create table if not exists public.predictions (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users(id) on delete cascade,
  ticker                text not null,
  signal                text,
  confidence            int,
  price_target          text,
  price_at_prediction   numeric,
  summary               text,
  payload               jsonb,
  created_at            timestamptz not null default now()
);

-- ── Portfolio positions ───────────────────────────────────────────────────────
create table if not exists public.positions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  ticker      text not null,
  shares      numeric not null,
  avg_cost    numeric not null,
  created_at  timestamptz not null default now()
);

-- ── Price / signal alerts ─────────────────────────────────────────────────────
create table if not exists public.alerts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  ticker        text not null,
  type          text not null,                  -- price_above | price_below | signal_change
  threshold     numeric,
  last_signal   text,
  active        boolean not null default true,
  triggered_at  timestamptz,
  created_at    timestamptz not null default now()
);

-- ── Auto-provision a profile row on signup ────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ════════════════════════════════════════════════════════════════════════════
-- Row-Level Security — every table: users see only their own rows
-- ════════════════════════════════════════════════════════════════════════════
alter table public.profiles    enable row level security;
alter table public.watchlist   enable row level security;
alter table public.predictions enable row level security;
alter table public.positions   enable row level security;
alter table public.alerts      enable row level security;

-- Profiles: a user may read/update only their own row.
drop policy if exists "own profile read"   on public.profiles;
drop policy if exists "own profile update" on public.profiles;
create policy "own profile read"   on public.profiles for select using (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id);

-- Helper to apply a standard owner policy set to a table.
do $$
declare t text;
begin
  foreach t in array array['watchlist','predictions','positions','alerts'] loop
    execute format('drop policy if exists "own %1$s select" on public.%1$s;', t);
    execute format('drop policy if exists "own %1$s insert" on public.%1$s;', t);
    execute format('drop policy if exists "own %1$s update" on public.%1$s;', t);
    execute format('drop policy if exists "own %1$s delete" on public.%1$s;', t);
    execute format('create policy "own %1$s select" on public.%1$s for select using (auth.uid() = user_id);', t);
    execute format('create policy "own %1$s insert" on public.%1$s for insert with check (auth.uid() = user_id);', t);
    execute format('create policy "own %1$s update" on public.%1$s for update using (auth.uid() = user_id);', t);
    execute format('create policy "own %1$s delete" on public.%1$s for delete using (auth.uid() = user_id);', t);
  end loop;
end $$;

-- Indexes
create index if not exists idx_watchlist_user   on public.watchlist(user_id);
create index if not exists idx_predictions_user on public.predictions(user_id, created_at desc);
create index if not exists idx_positions_user   on public.positions(user_id);
create index if not exists idx_alerts_active     on public.alerts(active) where active = true;
