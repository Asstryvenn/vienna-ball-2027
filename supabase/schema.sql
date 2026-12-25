-- The whole database in one file. Paste it into Supabase, SQL Editor, Run. Safe to run again.
create extension if not exists pgcrypto;

-- Vienna Ball: the old site kept its own "settings" table (id, data). The base uses settings(key, value),
-- so the old one is kept under another name and its values are copied into the "ball" key further below
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'settings' and column_name = 'data')
     and not exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'ball_settings_legacy') then
    alter table public.settings rename to ball_settings_legacy;
  end if;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text not null default '',
  lang text not null default 'en',
  data jsonb not null default '{}'::jsonb,   -- anything the project itself keeps about a person
  role text not null default 'user' check (role in ('user', 'admin')),
  blocked boolean not null default false,
  email_verified boolean not null default false,
  notify_email boolean not null default true,
  terms_at timestamptz,                      -- when the terms were accepted
  session_from timestamptz,                  -- sessions started earlier do not work
  last_seen timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists profiles_email_idx on public.profiles (lower(email));

create table if not exists public.otp_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  purpose text not null check (purpose in ('signup', 'login', 'reset')),
  code_hash text not null,
  attempts int not null default 0,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists otp_codes_user_idx on public.otp_codes (user_id, created_at desc);

-- support, bug reports and ideas. They are erased together with the account
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  kind text not null check (kind in ('support', 'bug', 'idea')),
  text text not null,
  email text,
  info jsonb not null default '{}',
  screenshot text,
  has_shot boolean generated always as (screenshot is not null) stored,
  status text not null default 'new' check (status in ('new', 'work', 'done')),
  created_at timestamptz not null default now()
);
create index if not exists feedback_time_idx on public.feedback (created_at desc);
create index if not exists feedback_user_idx on public.feedback (user_id);

-- counters for rate limits
create table if not exists public.hits (k text primary key, n int not null default 0, until timestamptz not null);
create index if not exists hits_until_idx on public.hits (until);
create table if not exists public.activity (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
create index if not exists activity_day_idx on public.activity (day);
create table if not exists public.settings (key text primary key, value jsonb not null default '{}', updated_at timestamptz not null default now());
-- one mailing a day per person, even if the cron runs twice
create table if not exists public.mail_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
-- who changed what in the admin panel
create table if not exists public.admin_log (
  id bigint generated always as identity primary key,
  admin_id uuid,
  action text not null,
  target text not null default '',
  info jsonb not null default '{}',
  created_at timestamptz not null default now()
);


-- ---------- Vienna Ball ----------
-- student registrations for the ball with QR tickets. Erased together with the account
create table if not exists public.ball_registrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  first_name text not null check (char_length(btrim(first_name)) between 1 and 60),
  last_name text not null check (char_length(btrim(last_name)) between 1 and 60),
  grade text not null check (char_length(btrim(grade)) between 1 and 6),
  phone text not null check (phone ~ '^\+?[0-9 ()-]{10,20}$'),
  has_pair boolean not null default false,
  pair_name text check (pair_name is null or char_length(pair_name) <= 120),
  pair_school text check (pair_school is null or char_length(pair_school) <= 120),
  pair_phone text check (pair_phone is null or pair_phone ~ '^\+?[0-9 ()-]{10,20}$'),
  parent_consent boolean not null check (parent_consent),
  status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  ticket_code uuid not null unique default gen_random_uuid(),
  pair_ticket_code uuid not null unique default gen_random_uuid(),
  checked_in_at timestamptz,
  pair_checked_in_at timestamptz,
  admin_note text check (admin_note is null or char_length(admin_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- alumni applications from /zayavka/. The table may already exist from the old site: it is kept with its rows
create table if not exists public.alumni_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  phone text not null check (phone ~ '^\+?[0-9 ()-]{10,20}$'),
  help text[] not null check (cardinality(help) between 1 and 3 and help <@ array['money', 'organization', 'company']::text[]),
  status text not null default 'new' check (status in ('new', 'contacted', 'helped', 'declined')),
  admin_note text check (admin_note is null or char_length(admin_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- the old site let the browser add applications itself; now only the server does
drop policy if exists "alumni: оставить заявку" on public.alumni_requests;
drop policy if exists "alumni: видит админ" on public.alumni_requests;
drop policy if exists "alumni: меняет админ" on public.alumni_requests;
drop policy if exists "alumni: удаляет админ" on public.alumni_requests;
-- ball settings from the old site move into settings under the key "ball"
do $$ begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'ball_settings_legacy') then
    insert into public.settings (key, value) select 'ball', data from public.ball_settings_legacy where id = 1 on conflict (key) do nothing;
  end if;
end $$;

-- Checks a code in one step: parallel requests cannot get around the attempt limit
create or replace function public.use_otp(p_user uuid, p_purpose text, p_hash text, p_max int default 5)
returns text language plpgsql security definer set search_path = '' as $$
declare r public.otp_codes;
begin
  select * into r from public.otp_codes
   where user_id = p_user and purpose = p_purpose and used_at is null
   order by created_at desc limit 1 for update;
  if not found then return 'none'; end if;
  if r.expires_at < now() then return 'expired'; end if;
  if r.attempts >= p_max then return 'locked'; end if;
  if r.code_hash = p_hash then
    update public.otp_codes set used_at = now() where id = r.id;
    return 'ok';
  end if;
  update public.otp_codes set attempts = attempts + 1 where id = r.id;
  if r.attempts + 1 >= p_max then return 'locked'; end if;
  return 'wrong';
end $$;

-- A counter in one step: parallel requests cannot get around the limit
create or replace function public.hit(p_key text, p_secs int)
returns int language sql security definer set search_path = '' as $$
  insert into public.hits as h (k, n, until) values (p_key, 1, now() + make_interval(secs => p_secs))
  on conflict (k) do update set
    n = case when h.until < now() then 1 else h.n + 1 end,
    until = case when h.until < now() then excluded.until else h.until end
  returning n;
$$;
create or replace function public.unhit(p_key text)
returns void language sql security definer set search_path = '' as $$
  update public.hits set n = greatest(n - 1, 0) where k = p_key;
$$;

create or replace function public.admin_stats()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'new7', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'active7', (select count(*) from public.profiles where last_seen > now() - interval '7 days'),
    'tickets', (select count(*) from public.feedback where status <> 'done'),
    'days', (select jsonb_agg(jsonb_build_object('d', x.d,
        'r', (select count(*) from public.profiles p where p.created_at >= x.d and p.created_at < x.d + 1),
        'a', (select count(*) from public.activity a where a.day = x.d)) order by x.d)
      from (select (current_date - g)::date as d from generate_series(0, 29) g) x)
  );
$$;
create or replace function public.admin_users(p_q text, p_limit int, p_offset int)
returns jsonb language sql stable security definer set search_path = '' as $$
  with f as (
    select p.* from public.profiles p
     where coalesce(p_q, '') = '' or strpos(lower(p.email), lower(p_q)) > 0 or strpos(lower(p.name), lower(p_q)) > 0
  ), pg as (
    select * from f order by created_at desc, id limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
  )
  select jsonb_build_object('total', (select count(*) from f), 'rows', coalesce((select jsonb_agg(jsonb_build_object(
    'id', p.id, 'email', p.email, 'name', p.name, 'created_at', p.created_at, 'last_seen', p.last_seen,
    'email_verified', p.email_verified, 'role', p.role, 'blocked', p.blocked) order by p.created_at desc, p.id) from pg p), '[]'::jsonb));
$$;

-- Every table is closed to the browser: only the server works with them, using the service role key
do $$ declare t text; begin
  foreach t in array array['profiles','otp_codes','feedback','hits','activity','settings','mail_log','admin_log','ball_registrations','alumni_requests'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to service_role', t);
  end loop;
end $$;
grant usage on schema public to service_role;
revoke all on function public.use_otp(uuid, text, text, int), public.hit(text, int), public.unhit(text), public.admin_stats(), public.admin_users(text, int, int) from public, anon, authenticated;
grant execute on function public.use_otp(uuid, text, text, int), public.hit(text, int), public.unhit(text), public.admin_stats(), public.admin_users(text, int, int) to service_role;
notify pgrst, 'reload schema';

-- The result: 10 rows, rls and server true, browser false
select c.relname as "table", c.relrowsecurity as rls,
  has_table_privilege('service_role', c.oid, 'select') as server,
  has_table_privilege('anon', c.oid, 'select') or has_table_privilege('authenticated', c.oid, 'select') as browser
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('profiles','otp_codes','feedback','hits','activity','settings','mail_log','admin_log','ball_registrations','alumni_requests') order by 1;
