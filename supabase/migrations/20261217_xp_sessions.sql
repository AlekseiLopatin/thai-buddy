-- Existing Thai Buddy installations with private profiles only.
-- No historical XP is recalculated. New clients detect this column on profile load.
begin;
alter table public.profiles add column if not exists xp_sessions uuid[] not null default '{}';
grant update (xp_sessions) on public.profiles to authenticated;
commit;
