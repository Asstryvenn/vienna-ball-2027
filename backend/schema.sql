-- Vienna Ball 2027: база для личного кабинета и админки.
-- Как применить: Supabase → SQL Editor → New query → вставить весь файл → Run.
-- Файл можно запускать повторно: он ничего не удаляет.

create extension if not exists pgcrypto;

-- ---------- администраторы ----------
create table if not exists public.admins (
  email text primary key
);
insert into public.admins (email) values ('bajbosynovnurali@icloud.com') on conflict do nothing;
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

-- true, если вошедший человек есть в списке администраторов
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- настройки бала (одна строка) ----------
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.settings (id, data) values (1, jsonb_build_object(
  'registration_open', false,
  'date_text', 'Зима 2027, дату объявим скоро',
  'ball_date', '',
  'time_text', '',
  'venue', 'Пятизвёздочный отель Астаны',
  'address', '',
  'map_url', '',
  'schedule', '',
  'dress_code', 'Вечерний. Девушки приходят в длинных вечерних платьях, без мини. Юноши в костюмах или смокингах.',
  'price', '',
  'payment_info', 'Оплата через Kaspi. Реквизиты появятся здесь, когда откроется продажа.',
  'ticket_note', 'Покажите QR-код на входе. Один код пропускает одного человека.',
  'fund_goal', 4000000,
  'fund_raised', 0,
  'fund_updated', ''
)) on conflict do nothing;

alter table public.settings enable row level security;
drop policy if exists "settings: все читают" on public.settings;
create policy "settings: все читают" on public.settings for select using (true);
drop policy if exists "settings: меняет админ" on public.settings;
create policy "settings: меняет админ" on public.settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
revoke all on public.settings from anon, authenticated;
grant select on public.settings to anon, authenticated;
grant update (data, updated_at) on public.settings to authenticated;

-- ---------- регистрации на бал ----------
create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  email text default (auth.jwt() ->> 'email'),
  first_name text not null check (char_length(btrim(first_name)) between 1 and 60),
  last_name text not null check (char_length(btrim(last_name)) between 1 and 60),
  grade text not null check (char_length(btrim(grade)) between 1 and 6),
  phone text not null check (phone ~ '^\+?[0-9 ()-]{10,20}$'),
  has_pair boolean not null default false,
  pair_name text check (pair_name is null or char_length(pair_name) <= 120),
  pair_school text check (pair_school is null or char_length(pair_school) <= 120),
  pair_phone text check (pair_phone is null or pair_phone = '' or pair_phone ~ '^\+?[0-9 ()-]{10,20}$'),
  parent_consent boolean not null check (parent_consent),
  status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  ticket_code uuid not null unique default gen_random_uuid(),
  pair_ticket_code uuid not null unique default gen_random_uuid(),
  checked_in_at timestamptz,
  pair_checked_in_at timestamptz,
  admin_note text check (admin_note is null or char_length(admin_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pair_complete check (
    not has_pair or (char_length(btrim(coalesce(pair_name, ''))) > 0 and char_length(btrim(coalesce(pair_school, ''))) > 0)
  )
);

alter table public.registrations enable row level security;

drop policy if exists "reg: свои или админ" on public.registrations;
create policy "reg: свои или админ" on public.registrations for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- ученик создаёт только свою запись и только пока регистрация открыта
drop policy if exists "reg: создать свою" on public.registrations;
create policy "reg: создать свою" on public.registrations for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and coalesce((select (s.data ->> 'registration_open')::boolean from public.settings s where s.id = 1), false)
  );

drop policy if exists "reg: меняет админ" on public.registrations;
create policy "reg: меняет админ" on public.registrations for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "reg: удаляет админ" on public.registrations;
create policy "reg: удаляет админ" on public.registrations for delete to authenticated
  using (public.is_admin());

-- права на колонки: ученик не может сам поставить себе «оплачено» или выбрать код билета
revoke all on public.registrations from anon, authenticated;
grant select on public.registrations to authenticated;
grant insert (first_name, last_name, grade, phone, has_pair, pair_name, pair_school, pair_phone, parent_consent)
  on public.registrations to authenticated;
grant update (first_name, last_name, grade, phone, has_pair, pair_name, pair_school, pair_phone,
  status, checked_in_at, pair_checked_in_at, admin_note, updated_at)
  on public.registrations to authenticated;
grant delete on public.registrations to authenticated;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
drop trigger if exists registrations_touch on public.registrations;
create trigger registrations_touch before update on public.registrations
  for each row execute function public.touch_updated_at();
drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

grant usage on schema public to anon, authenticated;

-- ---------- заявки выпускников (страница alumni.html) ----------
-- Форму заполняют без входа; видит и меняет заявки только админ.
create table if not exists public.alumni_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  phone text not null check (phone ~ '^\+?[0-9 ()-]{10,20}$'),
  help text[] not null check (
    cardinality(help) between 1 and 3
    and help <@ array['money', 'organization', 'company']::text[]
  ),
  status text not null default 'new' check (status in ('new', 'contacted', 'helped', 'declined')),
  admin_note text check (admin_note is null or char_length(admin_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.alumni_requests enable row level security;

drop policy if exists "alumni: оставить заявку" on public.alumni_requests;
create policy "alumni: оставить заявку" on public.alumni_requests for insert to anon, authenticated
  with check (status = 'new' and admin_note is null);

drop policy if exists "alumni: видит админ" on public.alumni_requests;
create policy "alumni: видит админ" on public.alumni_requests for select to authenticated
  using (public.is_admin());

drop policy if exists "alumni: меняет админ" on public.alumni_requests;
create policy "alumni: меняет админ" on public.alumni_requests for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "alumni: удаляет админ" on public.alumni_requests;
create policy "alumni: удаляет админ" on public.alumni_requests for delete to authenticated
  using (public.is_admin());

revoke all on public.alumni_requests from anon, authenticated;
grant insert (name, phone, help) on public.alumni_requests to anon, authenticated;
grant select, delete on public.alumni_requests to authenticated;
grant update (status, admin_note, updated_at) on public.alumni_requests to authenticated;

drop trigger if exists alumni_touch on public.alumni_requests;
create trigger alumni_touch before update on public.alumni_requests
  for each row execute function public.touch_updated_at();
