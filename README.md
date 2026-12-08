# HabitKit — Small habits, big December

A daily habit tracker in a single self-contained HTML file. Tick off small
habits, watch streaks grow, and finish a 66-day challenge. Everything is
saved on your device only — no backend, no signup, no account.

**Live:** https://abhiramunni.github.io/habitkit/
QA: 93/93 headless jsdom assertions passed, node --check OK, zero uncaught JS errors (8 Dec 2026).


## What it does

- **Today's habits** — six seeded habits with a tap-to-tick circle, time-of-day
  tag, current streak, a 7-day dot strip and one line on why it matters.
  Ticking updates the completion ring, streaks, the habit wall and the week
  chart live.
- **Completion ring** — an SVG ring over the hero photo shows today's share
  done, plus a plain-words line explaining what it means.
- **The habit wall** — every habit as a card with a 28-day mini-grid. Tap any
  square to mark a past day (or today) done or not done. Each card shows
  streak, best streak and 14-day completion.
- **66-day challenge** — seeded with "Tea without sugar", started 25 Nov 2026,
  on day 14 of 66 on 8 Dec 2026, with milestone markers at days 21, 42 and 66.
  A picker lets you start your own challenge on any habit, starting today.
- **Habit library** — 12 starter habits in four groups (Mind, Body, Work,
  Calm). One tap adds it as your own habit, not a sample.
- **Weekly review** — a canvas bar chart of the last 7 days plus an
  auto-written plain-words summary (best day, weakest day, week average).
- **Focus timer** — a 2-minute starter and a 25-minute focus option with
  start / pause / reset. It never ticks a habit for you.
- **Six guides** — the 2-minute rule, habit stacking, never miss twice,
  temptation bundling, designing your environment, and track-don't-judge, as
  expandable plain-language cards.
- **Add your own** — name, time of day, frequency (Daily / Weekdays /
  Weekends), optional target minutes and a "why it matters" line.
- **Share & tidy up** — copy a WhatsApp-friendly week summary, remove only
  the sample habits (your own entries survive), or erase everything with a
  two-tap confirm.
- **Onboarding coach** — a 3-step overlay on first visit (Next / Skip), and a
  full-screen cinematic intro (quick version on return visits).

## Hand-verified seed numbers (Tue 8 Dec 2026)

Seeded habits, done-days stored as local dates (days ago):

| Habit | Today | Streak | Best | 14-day |
|---|---|---|---|---|
| Revise KTU — 60 min | done | 5 | 6 | 12/14 |
| Apply to one job | done | 3 | 3 | 10/14 |
| 30-minute walk | done | 4 | 4 | 12/14 |
| Read 10 pages | not done | 0 | 6 | 12/14 |
| Tea without sugar | done | 14 | 14 | 14/14 |
| Lights out by 11:30 | done | 1 | 2 | 9/14 |

- Today: **5 of 6 done (83%)**
- Last 7 days (days ago 0–6): **5, 5, 6, 5, 4, 5, 5** of 6 — week average **83%**
- Best day: **6 Dec, all 6 done**. Weakest: **4 Dec, 4 of 6**.
- Challenge: **day 14 of 66 (21%)**

Streak rule: consecutive done days counting back from today; 0 if today is
not done. Note: ticking "Read 10 pages" today completes a 7-day run (days
ago 1–6 were already done), so its streak becomes 7 — that is the rule
working, not a bug.

## How to use

1. Open the live link (or open `index.html` directly in a browser).
2. Tap the round button beside a habit when you do it. Tap again to undo.
3. Add your own habits with the form at the bottom, or one tap from the
   library.
4. When you are done with the samples, use **Remove sample habits** — your
   own habits stay.
5. **Copy my week summary** puts a short text summary in the box below the
   buttons (and on the clipboard where the browser allows it).

## Tech notes

- One file: `index.html` (~58 KB). HTML + CSS + JS, Google Fonts (Fraunces
  + Inter), inline SVG icons only, no emoji in the UI.
- Photos are local files (`habitkit-hero.webp`, `habitkit-flatlay.webp`) with
  a slow Ken Burns drift; a missing photo hides itself instead of breaking
  the layout.
- Storage: `localStorage` only, key `habitkit_state_v1`. Seeded state is
  saved on first boot so a refresh keeps the same habits. Dates are built
  from local `Date` objects (never `toISOString`, which shifts a day in IST
  evenings).
- QA: `node qa-test.js` runs a headless jsdom harness (93 assertions, all
  green) covering the seed numbers, ticking, the 28-day grids, the timer,
  the coach, the library, the summary copy and sample removal.
- Publishing: `split-publish.py` splits `index.html` into ~3.2 KB parts under
  `pubchunks/` for the GitHub web editor; the parts rejoin byte-identical.

## Files

- `index.html` — the app
- `habitkit-hero.webp`, `habitkit-flatlay.webp` — photos
- `qa-test.js` — headless jsdom QA harness
- `split-publish.py` — chunk splitter for publishing
- `favicon.svg`, `404.html`, `robots.txt`, `.nojekyll`, `LICENSE`, `MANIFEST.txt`

## License

MIT — Copyright 2026 Abhiram Unni. See `LICENSE`.
