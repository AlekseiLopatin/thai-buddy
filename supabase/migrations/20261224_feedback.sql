-- Stage 6A. Run separately after the normal schema setup.
-- Review as the database owner, not through the public client API.
begin;

create table if not exists public.feedback_reports (
  id uuid primary key,
  category text not null check (category in ('translation','pronunciation','technical','suggestion','other')),
  message text not null check (char_length(message) between 1 and 1000 and message ~ '[^[:space:]]'),
  exercise_id text check (char_length(exercise_id) between 1 and 200
    and exercise_id ~ '^(lesson|review|diagnostic|letters-[a-z]+|market):[A-Za-z0-9_:,ก-๛-]+$'),
  created_at timestamptz not null default now()
);
create index if not exists feedback_reports_created_idx on public.feedback_reports (created_at);
alter table public.feedback_reports enable row level security;
revoke all on public.feedback_reports from public, anon, authenticated;

create or replace function public.submit_feedback(
  p_id uuid, p_category text, p_message text, p_exercise text
) returns void
language plpgsql security definer set search_path = pg_catalog
as $$
begin
  -- A shared safety ceiling for the pilot, not a per-user tracking identifier.
  perform pg_advisory_xact_lock(60241, 1);
  if exists (select from public.feedback_reports where id = p_id) then
    return;
  end if;
  if exists (select from public.feedback_reports
             where created_at > now() - interval '1 minute' offset 59) then
    raise exception 'Feedback busy, please retry later';
  end if;
  insert into public.feedback_reports(id, category, message, exercise_id)
  values (p_id, p_category, btrim(p_message), p_exercise);
end;
$$;
revoke all on function public.submit_feedback(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.submit_feedback(uuid,text,text,text) to anon, authenticated;

commit;
