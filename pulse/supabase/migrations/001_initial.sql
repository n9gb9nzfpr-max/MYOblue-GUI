-- Enable UUID extension
create extension if not exists "pgcrypto";

-- ── Profiles (extends auth.users) ──────────────────────────────────────────
create table public.profiles (
  id                     uuid references auth.users on delete cascade primary key,
  email                  text,
  subscription_tier      text not null default 'free' check (subscription_tier in ('free', 'pro')),
  stripe_customer_id     text unique,
  stripe_subscription_id text,
  predictions_used_today integer not null default 0,
  predictions_reset_at   timestamptz not null default now(),
  created_at             timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ── Watchlist ───────────────────────────────────────────────────────────────
create table public.watchlist (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null references auth.users on delete cascade,
  ticker    text not null,
  added_at  timestamptz not null default now(),
  unique (user_id, ticker)
);

alter table public.watchlist enable row level security;

create policy "Users can manage own watchlist"
  on public.watchlist for all using (auth.uid() = user_id);

-- ── Predictions ─────────────────────────────────────────────────────────────
create table public.predictions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users on delete cascade,
  ticker       text not null,
  signal       text,
  confidence   integer,
  price_target text,
  expected_move text,
  timeframe    text,
  analysis     jsonb,
  created_at   timestamptz not null default now()
);

alter table public.predictions enable row level security;

create policy "Users can manage own predictions"
  on public.predictions for all using (auth.uid() = user_id);

-- ── Alerts ──────────────────────────────────────────────────────────────────
create table public.alerts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users on delete cascade,
  ticker       text not null,
  type         text not null check (type in ('price_above', 'price_below', 'signal_change')),
  threshold    numeric,
  is_active    boolean not null default true,
  triggered_at timestamptz,
  created_at   timestamptz not null default now()
);

alter table public.alerts enable row level security;

create policy "Users can manage own alerts"
  on public.alerts for all using (auth.uid() = user_id);

-- Indexes
create index idx_watchlist_user   on public.watchlist(user_id);
create index idx_predictions_user on public.predictions(user_id, created_at desc);
create index idx_alerts_active    on public.alerts(is_active) where is_active = true;
