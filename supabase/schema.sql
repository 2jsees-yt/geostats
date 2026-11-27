-- GeoStats starter schema
-- Run this in Supabase SQL Editor. Enable RLS before using this with real data.
create extension if not exists pgcrypto;

create table if not exists public.countries (
  code text primary key,
  name text not null unique,
  flag text
);

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  youtube_id text unique,
  title text not null,
  published_at date,
  thumbnail_url text,
  youtube_url text,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.rounds (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos(id) on delete cascade,
  round_number integer not null check (round_number > 0),
  actual_country_code text references public.countries(code),
  guessed_country_code text references public.countries(code),
  score integer check (score is null or score >= 0),
  notes text,
  created_at timestamptz not null default now(),
  unique(video_id, round_number)
);

create index if not exists rounds_video_id_idx on public.rounds(video_id);
create index if not exists rounds_actual_country_idx on public.rounds(actual_country_code);
create index if not exists videos_published_at_idx on public.videos(published_at desc);

-- Public read access is suitable only if these statistics are intended to be public.
-- For an admin-only editing workflow, use Supabase Auth and restrict writes to authenticated users.
alter table public.countries enable row level security;
alter table public.videos enable row level security;
alter table public.rounds enable row level security;

drop policy if exists "Public can read countries" on public.countries;
create policy "Public can read countries" on public.countries for select using (true);
drop policy if exists "Public can read videos" on public.videos;
create policy "Public can read videos" on public.videos for select using (true);
drop policy if exists "Public can read rounds" on public.rounds;
create policy "Public can read rounds" on public.rounds for select using (true);

-- IMPORTANT: Do not add unrestricted public INSERT/UPDATE/DELETE policies.
-- Configure authenticated admin policies before enabling cloud editing.
