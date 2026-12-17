-- Thai Buddy: run once in the SQL Editor of a NEW Supabase project.
-- Do not combine with schema.sql or the legacy migration.
-- Existing objects cause an error instead of changing an existing installation.
begin;

create table public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  username         text unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name     text,
  avatar_emoji     text default '🧑‍🎓',
  gender           text not null default 'female' check (gender in ('female','male')),
  placed           boolean default false,
  level            int not null default 1 check (level between 1 and 5),
  xp               int not null default 0 check (xp >= 0),
  xp_sessions      uuid[] not null default '{}', -- credited account sessions, never exposed in public_profiles
  streak           int default 0,
  last_active_date date,
  daily_goal       int default 30,
  today_date       date,
  today_xp         int default 0,
  completed_lessons jsonb default '[]'::jsonb,
  srs              jsonb default '{}'::jsonb,
  updated_at       timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "users update own profile"
  on public.profiles for update
  to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Auto-create a profile row whenever a new auth user signs up.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = pg_catalog
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create table public.friendships (
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at   timestamptz default now(),
  primary key (requester_id, addressee_id)
);

create index friendships_addressee_idx on public.friendships (addressee_id);

alter table public.friendships enable row level security;

create policy "see own friendships"
  on public.friendships for select
  to authenticated using (auth.uid() = requester_id or auth.uid() = addressee_id);

create policy "remove own friendships"
  on public.friendships for delete
  to authenticated using (auth.uid() = requester_id or auth.uid() = addressee_id);

revoke all on public.profiles, public.friendships from public, anon, authenticated;
grant usage on schema public to authenticated;
grant select on public.profiles, public.friendships to authenticated;
grant update (username, display_name, avatar_emoji, gender, placed, level, xp, xp_sessions, streak,
  last_active_date, daily_goal, today_date, today_xp, completed_lessons, srs)
  on public.profiles to authenticated;
create policy "read own profile" on public.profiles for select to authenticated
  using (id = auth.uid());

-- Owner view intentionally bypasses the owner-only SELECT policy. Never include
-- display_name (potential email prefix), preferences or learning history.
create view public.public_profiles with (security_barrier=true) as
  select id, username, username as display_name, avatar_emoji, xp
  from public.profiles where username is not null and auth.uid() is not null;
revoke all on public.public_profiles from public, anon, authenticated;
grant select on public.public_profiles to authenticated;

create function public.advance_profile_revision() returns trigger
language plpgsql set search_path = pg_catalog as $$
begin
  new.updated_at := greatest(clock_timestamp(), old.updated_at + interval '1 microsecond');
  return new;
end;
$$;
revoke execute on function public.advance_profile_revision() from public, anon, authenticated;
create trigger advance_profile_revision before update on public.profiles
  for each row execute function public.advance_profile_revision();

grant insert (requester_id, addressee_id, status), update (status), delete
  on public.friendships to authenticated;
alter table public.friendships add constraint friendships_distinct_users check (requester_id <> addressee_id);
create unique index friendships_unique_pair on public.friendships
  (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create policy "send requests as self" on public.friendships for insert to authenticated
  with check (requester_id = auth.uid() and status = 'pending');
create policy "accept requests to me" on public.friendships for update to authenticated
  using (addressee_id = auth.uid() and status = 'pending')
  with check (addressee_id = auth.uid() and status = 'accepted');
commit;
