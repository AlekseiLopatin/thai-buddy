# Deploying Thai Buddy

## Verify the release locally

Use a clean checkout of the intended release, not a working directory with
untracked assets or a previous installation. The local reference environment
is Node.js 24.13.0 and npm 11.6.2. Keep package.json and package-lock.json together.

For a guest-only check, leave both Supabase settings unset, including in the
shell and local environment files. The build downloads fonts from Google Fonts.

```bash
npm ci
npm run lint
npm test
npm run build
npm run start -- -H 127.0.0.1 -p 3138
```

In a second terminal, with Playwright Chromium installed, run:

```bash
npx playwright test tests/audio.spec.ts --workers=1
npx playwright test --config=tests/playwright.sync.config.ts
```

With Microsoft Edge installed, you can set PLAYWRIGHT_CHANNEL to msedge
instead. The audio suite expects the local server on port 3138. The sync
suite starts an isolated app and mock service on ports 3151 and 54399.
Never point these tests at a live account or database.

- If npm ci fails, stop and investigate the lockfile. Do not bypass the
  check with force or legacy peer dependency options.
- Confirm the recording tests pass and the release includes all 863 MP3s
  under public/audio, both recording registries in src/lib and AudioSpeed.tsx.
  Playback uses packaged files; no speech generation credentials are needed.
- Review git status --short, then stage only explicitly approved paths.
  Check git diff --cached --stat and git diff --cached --check before committing.
  Keep local audits, credentials, environment files and unrelated edits out of the release.

## Configure Vercel

Use the existing linked project. For a new installation, import the repository
and choose the directory containing package.json as the project root.
Check the Next.js preset, Node.js 24.x, install command (npm ci) and build
command (npm run build) in [build settings](https://vercel.com/docs/deployments/configure-a-build).
Check the configured [production branch](https://vercel.com/docs/deployments/git)
before pushing: a push to that branch can publish immediately.

For accounts and feedback, follow [Supabase setup](SUPABASE_SETUP.md) first.
Check the profile and XP prerequisites, then apply the separate
[feedback migration](supabase/migrations/20261224_feedback.sql) to new and
existing databases before rollout, unless already applied. The base setup
alone does not install the feedback function. Verify guest and signed-in
submissions in an isolated test project before publishing.
Use the URL and public browser key from the **same** project for each environment.

| Variable | Example only |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `sb_publishable_<public-key>` |

The application reads the ANON_KEY variable name even for a publishable key.
Never use a service role key, secret key or OAuth client secret here.
For local account testing only, put the values in an untracked .env.local.

Set the pair under the project's [Environment Variables](https://vercel.com/docs/environment-variables/managing-environment-variables)
for Production before building. Use an isolated project for Preview or leave
both values unset for guest-only previews without feedback. Changes apply to new deployments,
not existing builds.

## Authentication and rollout

Set the Supabase Auth Site URL to the intended live origin. Allow the following
redirect URLs for each trusted origin (including http://localhost:3000 for
local account testing):

- `<origin>/auth/callback`
- `<origin>/auth/callback?next=/reset-password`

For Google sign-in, add the app origin to the OAuth client's JavaScript
origins. Use `https://<project-ref>.supabase.co/auth/v1/callback` as the
Google redirect URI, not the app callback.

Only after release approval, deploy the reviewed revision. Verify the deployed
commit and build logs. Reload older clients, then check guest access, audio
replay and speed, and account access where configured. Verify playback on
physical iPhones in Safari and Chrome before claiming mobile compatibility.
