<div align="center">

# Thai Buddy 🇹🇭

**Learn Thai the fun way — a gamified, inspired by Duolingo web app built for expats and beginners.**

Picture-based vocabulary · placement test · skill tree · spaced repetition · alphabet & tone trainer · polite gendered phrasing · light & dark themes · accounts & friends.

[**▶ Live demo**](https://thai-buddy.vercel.app) · [Setup](SUPABASE_SETUP.md) · [Deploy](DEPLOY.md)

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-auth%20%2B%20db-3fcf8e?logo=supabase&logoColor=white)

</div>

---

## Screenshots

| Sign in · _light_ | Learn map · _light_ | Sample lesson · _dark_ |
|:---:|:---:|:---:|
| ![Login](media/login.png) | ![Learn](media/learn.png) | ![Lesson](media/lesson.png) |
| **Alphabet & tones · _dark_** | **Friends · _light_** | |
| ![Letters](media/letters.png) | ![Friends](media/friends.png) | |

---

## Features

- 🎯 **Placement diagnostic** — 8–15 questions recommend a starting topic, not a proficiency rating. Reading, English-to-Thai choices, listening and everyday situations use the existing course vocabulary. Retake from Profile without losing progress.
- 🗺️ **Skill tree** — all lessons are open. The latest placement suggestion is separate from the course level earned through completed lessons.
- 🧠 **Guided practice** — meet new words before using them. Missed words return for practice; difficult constructions return through spaced review.
- 🔁 **Spaced repetition** — a Leitner system schedules every word you learn for review at growing intervals.
- 🖼️ **Picture-based vocabulary** — every word pairs a clear icon with its English label (open-source glyphs, **not** AI-generated).
- ✍️ **Clear, handwritten Thai** — set in *Mali* so the script feels natural but stays legible for learners.
- 🙏 **Polite, natural Thai** — phrases use the gendered polite ending (**ค่ะ / ครับ**), and the content teaches what Thais actually say (e.g. *แล้วเจอกัน* for "bye", not the stiff textbook form).
- ก **Alphabet & Tone Trainer** — study 44 consonants and 21 vowel forms, then match letters to sounds or identify them in spoken examples. Tone practice uses 10 audio-only prompts with feedback and a score for each tone. The Pronunciation Guide includes playable examples of tones and vowel contrasts.
- **Listening comprehension** — match spoken Thai to English meanings or Thai spelling. Switching to reading never counts as a listening attempt.
- **Build the sentence** — each of the 48 lessons ends with a scrambled phrase, a grammar tip and a breakdown of its parts. Beginners see pronunciation; level 2 offers an optional hint. Higher levels remove hints and add extra choices. Each construction has its own review schedule, separate from word knowledge.
- **Prices and shopping** — practise teens, tens, mixed baht prices, units, cash, QR payments and questions from vendors. Compare the full and fast pronunciations of 21 and other prices in the twenties. Short forms are listening cues, not alternative written spellings.
- **Conversational pronouns** — hear examples of omitted pronouns, nickname self-reference and เรา meaning either “we” or informal “I”.
- **Conversations · Buying fruit** — practise ordering, checking a total, responding to a bag offer and paying in cash or by QR. Ask for a slower repeat, reveal a model reply or switch to reading. Guided mode provides support. Challenge mode adds distractor tiles, price questions, substitutions, quantity changes, extra purchases and cash-only stalls. In the separate Bargaining scenario, ask once at a souvenir stall, then buy or walk away. Prices from 21 to 29 use the full pronunciation 80% of the time in Guided and 50% in Challenge. Replays preserve the selected pronunciation. Scarf prices vary from 80 to 300 baht; confirm the new total after a discount.
- **Conversation rewards** — Completed conversations earn up to 10 XP in Guided or 20 XP in Challenge and Bargaining. Independent answers earn full credit, hints 75%, retries 50% and shown answers 0%. The total is rounded once. Repeats, slow audio and switching to reading cost nothing. Only assessed steps count toward XP; preferences such as taking a bag neither earn nor cost points. A clear substitution schedules the intended fruit, number or classifier for review. Word-order mistakes, ambiguous answers and unknown orders schedule the full construction. Progress uses the same guest storage, daily goal and account sync as lessons.
- 🛒 **Real-life content for expats** — numbers & counting with classifiers, the market, ordering food, directions, and essential phrases.
- 🔊 **Audio** — 863 MP3 clips generated with Google Cloud Text-to-Speech (Chirp 3 HD) are served on demand. Zephyr and Charon are the main voices, with selected alternate takes. Choose 1× or 0.75×; the setting is shared across exercises and saved in this browser. If a clip is missing or fails to load, the app tries browser speech synthesis when a Thai voice is available.
  - Mobile browsers may block automatic playback. Tap the replay button to start audio manually. Playback on physical iPhones still needs verification.
  - During a 15-minute audio pause, Letters keeps examples readable and disables playback until the timer expires or you choose **Resume audio**.
- 🌗 **Light & dark themes** — warm "Refined Ember" palette, light by default, with a one-tap toggle.
- 👤 **Accounts & friends** — email / Google sign-in, cloud-synced progress, and a friends leaderboard.
- **Guest mode**: all lessons are available without signing up. Progress stays in the browser.

## How it works

1. **Try as guest** or **sign in** (email or Google), pick a username, and choose your polite ending (ค่ะ / ครับ — or skip and keep the default).
2. **Placement test** → a suggested starting topic. All lessons stay accessible. Choose **I don't know** rather than guessing. Unknown answers count separately from errors and give no credit. Audio can be replaced with reading.

   **Scoring:** first attempts count, including unknowns. Below 60%: practice recommended. At 60–79%: completed, with more practice recommended. At 80% or higher: completed. Passing requires at least one independently correct vocabulary answer. Older completions are retained. Each distinct word answered correctly earns 2 XP; passing adds 10 XP. A correct sentence alone earns 2 XP, never a lesson completion. All unknowns earn 0 XP.

   A final pair solved by elimination gets a separate check. An optional hint does not count as independent success; a correct answer with a hint preserves the review interval. In Review, a reading substitution never clears listening. Once reading is scheduled, extra substitutions earn no XP. Deferred listening returns when audio resumes.
3. **Learn map** → tap a lesson. Practise new words through pictures, reading, listening and Thai word choices. **Match the pairs** groups four reading checks, scoring each pair separately. **Complete the sentence** uses 46 everyday examples with polite endings, translations, audio and short explanations. Sentence answers count towards recall. Both formats also appear in Review when the relevant skills are due.
4. **Letters tab** → study the script and train tones.
5. **Review** → due words resurface via spaced repetition.
6. **Friends** → search by username, send/accept requests, compare XP.

### TEFL/ESL principles applied
- **Present → Practice** before testing
- **Spaced repetition** (Leitner boxes with growing intervals)
- **Mastery, not punishment** — mistakes recycle instead of costing lives
- **Comprehensible input** — pictures + English glosses everywhere
- **Varied retrieval** — recognition, recall, and listening
- **Real-life relevance** — money, market, food, directions, counting

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) + React |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 |
| Auth / DB | Supabase (Postgres, Auth, RLS) |
| Hosting | Vercel |
| Fonts | Poppins + Raleway (UI) · Mali (handwritten Thai) |

## Getting started

```bash
git clone <your-repo-url>
cd thai-buddy
npm install
npm run dev          # http://localhost:3000
```

The app runs in **local-only mode** (progress saved in the browser, no accounts) until
you add Supabase keys. To enable accounts, cloud sync, and friends, follow
[`SUPABASE_SETUP.md`](SUPABASE_SETUP.md):

Create `.env.local` with the two public settings described in the setup guide.

### Progress and sync

- **Guest import:** confirm before merging. Lessons are combined, the higher XP total wins and the guest copy stays on this device.
- **Account conflict:** choose **Merge with account** to combine sessions from both devices. Starting from 100 XP, separate lessons worth 20 and 18 result in 138 XP. Retrying the same session does not grant XP twice.
- **Compatibility:** older snapshots lack session IDs. Their totals use the higher value, not a sum. Existing installations need the [XP migration](supabase/migrations/20261217_xp_sessions.sql) and a page reload on both devices for new sessions.
- **Privacy:** only the owner can read the full profile. Signed-in users can find usernames, avatars and total XP. Scores are reported by the client.

### Local checks

```bash
npm test          # progress logic and in-memory PostgreSQL, no hosted credentials
npm run lint
npm run build
npm audit
```

## Project structure

```
src/
  app/              # routes: onboarding, diagnostic, learn, lesson, letters, review, leaderboard, profile
  components/       # LessonRunner, Quiz, TopBar, BottomNav, ThemeToggle, GenderChoice
  data/             # words.ts, alphabet.ts, curriculum.ts (the content)
  lib/              # progress (state + SRS), auth, db, theme, polite, exercises, supabase client/server
  proxy.ts          # keeps the Supabase session fresh
supabase/setup.sql  # new projects: tables, triggers and access policies
```

## Deployment

Deployed on Vercel — see [`DEPLOY.md`](DEPLOY.md). In short: set the two
`NEXT_PUBLIC_SUPABASE_*` environment variables in your host, then build.

## Roadmap

- [x] Add prerecorded synthetic Thai speech, adjustable playback speed and a browser fallback
- [ ] Verify audio on physical iPhones in Safari and Chrome
- [ ] Evaluate recordings by native Thai speakers for selected examples
- [x] Sentence-builder exercise (tap words into order)
- [ ] Offline support / richer PWA install
- [x] Restrict private profiles and expose a limited directory for friends
- [ ] More content: deeper levels, additional phrase packs

## License

MIT — free to use and learn from.

---

<div align="center">
Built with ❤️ for learning Thai.
</div>
