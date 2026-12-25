# Supabase setup (auth, friends and feedback)

> **New project:** run [setup.sql](supabase/setup.sql) once before the first signup.
> **Existing private profiles:** if profiles.xp_sessions is missing, apply
> [20261217_xp_sessions.sql](supabase/migrations/20261217_xp_sessions.sql) as database owner.
> **Legacy schema.sql without public_profiles:** apply [the privacy migration](supabase/migrations/20261216_progress_friends.sql)
> first, then the XP migration.
> **All installations:** complete the separate feedback step in section 3 below.
> Never rerun the old schema afterwards: it would reopen private profile reads.
> Do not deploy this client against the old policies or keep older clients writing during rollout.
> Back up before any live change. Verify on a separate test project first.
>
> The privacy migration stops on self-links or duplicate pairs. Review these rows before retrying;
> no automatic deletion is performed. Check for additional custom policies and grants.
> Local `npm test` uses an in-memory PostgreSQL instance with simulated auth, not a hosted project.
> Verify real email confirmation, OAuth, recovery and cross-device saves separately.
> Guest history remains on this browser. Imports require confirmation, combine lessons and
> use the higher XP, not the sum. XP is client reported, not a verified competitive score.

The app runs in **local mode** until you do this. Takes ~5 minutes.

## 1. Create a project
1. Go to [supabase.com](https://supabase.com) → sign in → **New project**.
2. Name it (e.g. `thai-buddy`), set a database password, pick a region near you, create.

## 2. Add your keys
1. In the dashboard: **Project Settings → API**.
2. Copy **Project URL** and the **publishable** key (the app still uses the ANON_KEY variable name).
3. Paste them into `.env.local` in this project:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
   ```
4. Restart the dev server (`npm run dev`) so Next.js picks up the env vars.

## 3. Create the database tables
1. Dashboard → **SQL Editor → New query**.
2. **Fresh databases only:** paste all of [`supabase/setup.sql`](supabase/setup.sql) and click **Run** once.
   This creates `profiles` + `friendships`, row-level-security policies, and a
   trigger that makes a profile row automatically on signup.
3. Confirm that `profiles`, `friendships`, the `public_profiles` view and `profiles.xp_sessions` exist.
4. **New and existing databases:** if not already applied, run
   [20261224_feedback.sql](supabase/migrations/20261224_feedback.sql) in a separate query as the database owner.
   It creates `public.feedback_reports` and `public.submit_feedback(uuid,text,text,text)`.
   Do not rerun the base schema on an existing database.
5. On a test project, submit a guest report from an exercise and account feedback
   from Profile. Check the two rows in Table Editor as the owner. Only the exercise
   report should have an `exercise_id`. Clients can submit via the function, not
   read or edit the inbox. Without Supabase configuration, feedback is unavailable.

## 4. Auth settings
- Enable email and password sign-in and email confirmation.
- Set **Site URL** to the live app origin (or `http://localhost:3000` for local-only testing).
- Allow both redirect URLs for each environment:
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/auth/callback?next=/reset-password`
- Open email links in the browser where you requested them. Never share recovery links.

## 5. (Optional) Google sign-in
1. **Authentication → Providers → Google** → enable.
2. Create OAuth credentials in [Google Cloud Console](https://console.cloud.google.com/)
   (OAuth client ID, type *Web*). Authorized redirect URI is the one Supabase shows
   on that provider page (`https://<your-project>.supabase.co/auth/v1/callback`).
3. Paste the Google **Client ID** and **Client secret** into Supabase and save.

## Done
Reload the app — you'll get sign-up / sign-in (and Google if configured), your
progress will sync to your account, and the Friends tab lets you search users by
username, send/accept requests, and see a real leaderboard.

## Verify account sync

Reload both clients after upgrading. With the same account in two separate browser profiles,
start at the same XP, complete different lessons, save one first and choose **Merge with account**
on the second. Reload both: both lessons should appear, with each award counted once.
If a response is lost, retry and merge again; the total should stay unchanged.

The private `xp_sessions` UUID array grows by one ID per credited session. It is saved with
XP under the same revision check, never in the searchable view. Do not prune it without a
retry retention policy. Older clients or schemas use the higher XP total; past awards cannot
be reconstructed. The directory exposes ID, username (also as display name), avatar and XP
to authenticated users, not email, review history, or speaking preferences.
