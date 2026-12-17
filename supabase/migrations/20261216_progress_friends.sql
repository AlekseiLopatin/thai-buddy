-- Apply after schema.sql, as table owner. Never re-run the legacy policies afterwards.
-- A duplicate reverse pair or self-link aborts the transaction; review manually.
begin;
alter table public.profiles add column if not exists gender text default 'female';
revoke all on public.profiles, public.friendships from public, anon, authenticated;
grant select on public.profiles, public.friendships to authenticated;
grant update (username, display_name, avatar_emoji, gender, placed, level, xp, streak,
  last_active_date, daily_goal, today_date, today_xp, completed_lessons, srs)
  on public.profiles to authenticated;
drop policy if exists "profiles readable by authenticated" on public.profiles;
drop policy if exists "users insert own profile" on public.profiles;
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated
  using (id = auth.uid());

-- Owner view intentionally bypasses the owner-only SELECT policy. Never include
-- display_name (potential email prefix), preferences or learning history.
create or replace view public.public_profiles with (security_barrier=true) as
  select id, username, username as display_name, avatar_emoji, xp
  from public.profiles where username is not null and auth.uid() is not null;
revoke all on public.public_profiles from public, anon, authenticated;
grant select on public.public_profiles to authenticated;

create or replace function public.advance_profile_revision() returns trigger
language plpgsql set search_path = pg_catalog as $$
begin
  new.updated_at := greatest(clock_timestamp(), old.updated_at + interval '1 microsecond');
  return new;
end;
$$;
revoke execute on function public.advance_profile_revision() from public, anon, authenticated;
drop trigger if exists advance_profile_revision on public.profiles;
create trigger advance_profile_revision before update on public.profiles
  for each row execute function public.advance_profile_revision();

grant insert (requester_id, addressee_id, status), update (status), delete
  on public.friendships to authenticated;
alter table public.friendships drop constraint if exists friendships_distinct_users;
alter table public.friendships add constraint friendships_distinct_users check (requester_id <> addressee_id);
create unique index if not exists friendships_unique_pair on public.friendships
  (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
drop policy if exists "send requests as self" on public.friendships;
create policy "send requests as self" on public.friendships for insert to authenticated
  with check (requester_id = auth.uid() and status = 'pending');
drop policy if exists "accept requests to me" on public.friendships;
create policy "accept requests to me" on public.friendships for update to authenticated
  using (addressee_id = auth.uid() and status = 'pending')
  with check (addressee_id = auth.uid() and status = 'accepted');
commit;
