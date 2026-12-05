-- Run this SQL in your Supabase SQL Editor when connecting Supabase

create table if not exists public.birthday_profiles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  access_token text not null,
  status text not null default 'ready',
  data jsonb not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_birthday_profiles_slug
  on public.birthday_profiles (slug);

create table if not exists public.birthday_reactions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.birthday_profiles(id) on delete cascade,
  profile_slug text not null,
  emoji text not null,
  message text,
  suspicion_score int,
  game_outcome text,
  created_at timestamptz default now()
);

create table if not exists public.birthday_rate_limits (
  key text primary key,
  count int not null default 1,
  reset_at timestamptz not null
);

-- Index supports fast bounded batch cleanup of expired rate-limit rows
create index if not exists idx_birthday_rate_limits_reset_at
  on public.birthday_rate_limits (reset_at);

-- Atomic shared rate-limiter function (used when Upstash Redis is not configured).
-- Hardened search_path (pg_catalog, pg_temp) prevents search_path hijacking;
-- all table references are explicitly schema-qualified.
-- Counter growth is capped at (p_limit + 1) to prevent integer overflow.
-- Expired rows are pruned opportunistically (~1% of calls, bounded to 100 rows)
-- and via public.cleanup_expired_rate_limits().
create or replace function public.check_rate_limit(
  p_key text,
  p_limit int,
  p_window_seconds int
)
returns table (current_count int, retry_after_seconds int)
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_now timestamptz := pg_catalog.now();
  v_reset timestamptz;
  v_count int;
  v_current_reset timestamptz;
begin
  if p_key is null or pg_catalog.char_length(pg_catalog.btrim(p_key)) = 0 or pg_catalog.char_length(p_key) > 256 then
    raise exception 'Invalid rate limit key' using errcode = '22023';
  end if;

  if p_limit is null or p_limit < 1 or p_limit > 10000 then
    raise exception 'Invalid rate limit' using errcode = '22023';
  end if;

  if p_window_seconds is null or p_window_seconds < 1 or p_window_seconds > 86400 then
    raise exception 'Invalid rate limit window' using errcode = '22023';
  end if;

  v_reset := v_now + pg_catalog.make_interval(secs => p_window_seconds);

  insert into public.birthday_rate_limits (key, count, reset_at)
  values (p_key, 1, v_reset)
  on conflict (key) do update
    set count = case
      when public.birthday_rate_limits.reset_at <= v_now then 1
      else pg_catalog.least(public.birthday_rate_limits.count + 1, p_limit + 1)
    end,
    reset_at = case
      when public.birthday_rate_limits.reset_at <= v_now then v_reset
      else public.birthday_rate_limits.reset_at
    end
  returning count, reset_at into v_count, v_current_reset;

  -- Opportunistic bounded cleanup (~1% of calls) so expired keys do not accumulate
  -- without running a delete on every request.
  if pg_catalog.random() < 0.01 then
    delete from public.birthday_rate_limits
    where ctid in (
      select ctid
      from public.birthday_rate_limits
      where reset_at <= v_now
      order by reset_at asc
      limit 100
    );
  end if;

  return query select
    v_count,
    pg_catalog.greatest(
      1,
      pg_catalog.ceil(extract(epoch from (v_current_reset - v_now)))::int
    );
end;
$$;

-- Optional scheduled cleanup helper (e.g. via pg_cron every hour)
create or replace function public.cleanup_expired_rate_limits(
  p_batch_size int default 500
)
returns int
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_deleted int;
begin
  if p_batch_size is null or p_batch_size < 1 or p_batch_size > 10000 then
    raise exception 'Invalid batch size' using errcode = '22023';
  end if;

  delete from public.birthday_rate_limits
  where ctid in (
    select ctid
    from public.birthday_rate_limits
    where reset_at <= pg_catalog.now()
    order by reset_at asc
    limit p_batch_size
  );

  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

-- Enable Row Level Security (server uses service_role key only)
alter table public.birthday_profiles enable row level security;
alter table public.birthday_reactions enable row level security;
alter table public.birthday_rate_limits enable row level security;

revoke all on function public.check_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, int, int) to service_role;

revoke all on function public.cleanup_expired_rate_limits(int) from public, anon, authenticated;
grant execute on function public.cleanup_expired_rate_limits(int) to service_role;
