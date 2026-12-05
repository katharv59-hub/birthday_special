-- Run this SQL in your Supabase SQL Editor when connecting Supabase

create table if not exists birthday_profiles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  access_token text not null,
  status text not null default 'ready',
  data jsonb not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_birthday_profiles_slug on birthday_profiles (slug);

create table if not exists birthday_reactions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references birthday_profiles(id) on delete cascade,
  profile_slug text not null,
  emoji text not null,
  message text,
  suspicion_score int,
  game_outcome text,
  created_at timestamptz default now()
);

-- Enable Row Level Security (server uses service_role key only)
alter table birthday_profiles enable row level security;
alter table birthday_reactions enable row level security;
