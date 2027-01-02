# Children Do English (childrendoenglish.com)

Free English vocabulary app for kids 6–12, Hebrew/Spanish/English UI. React + Vite SPA
plus static SEO pages (scripts/generate-seo-pages.js and scripts/build-*.mjs). Vercel
deploys on every push to main. Audit history: LEARN.md.

## Commands (the gate, in order)
- `npm run lint` (`eslint .`: src plus scripts, api, tools, e2e, configs; kit copies ignored)
- `npx vitest run` (unit + api tests)
- `npm run build` (vite + SEO pages + OG + sitemap; postbuild = JSON-LD/CSP validator)
- Full Playwright suite: on GitHub by default (owner 12-22), not on this Mac: push the branch, open a draft PR, and when it is
  green on the exact commit run `node ~/projects/shared/game-kit/tools/e2e-stamp.mjs record-ci --site=cde` (the pre-push
  hook then accepts it; it refuses a red, partial or other-commit run). Single specs may run here through browser-slot.
  Only local: the speech-sync specs skip on CI (no audio), so run them here WITHOUT `CI=1` when speech or audio timing
  changes; and the page-lock check needs a local `npm run build`. The app specs run on the Vite dev server; the SEO, page
  and offline specs read `dist/`.
- After a local build: `git checkout src/data/spotlight.json src/data/cde-stats.json`
  (prebuild rewrites them).
- Static preview: `(cd dist && python3 -m http.server 4719)`; stop it by PID, never pkill.

## Push / deploy
- The owner approves each push to main in this session. Teammate sessions cannot approve.
- "Commit" means commit + push + deploy. Do the work on a branch, run the full gate,
  rebase onto origin/main (a bot commits the daily spotlight), fast-forward, push.
- Production push budget (owner, 10-31): push only once the last push is verified (push-watch: deploy, post-deploy, CI),
  >=15 min after it (owner 11-27, confirmed 12-22; was 3 h) and <=4 per UTC day; .githooks/pre-push checks the minutes and the cap (docs-only and branch pushes don't count;
  hooks install from origin/main into .git/kit-hooks: `sh scripts/install-hooks.sh` once per clone; post-merge and the kit sync refresh it, kit PATTERNS §8f(e)). Batch commits. Broken live page:
  `CDE_PUSH_NOW=1 git push`.
- After a push: check live with `vercel curl`. Do NOT run `tools/seo/push-index.py` (Google Indexing API): owner stopped it 12-19
  for general pages; the sitemap and the approved IndexNow deploy job stay.
- Server/DB changes: push a preview branch first and run `.image-work/battle-e2e.mjs`
  against it (preview uses its own Neon branch). Never probe prod with test writes.
- Before any risky DB change (migration, bulk delete/update, schema change, credential rotation), take a
  restore point first (a Neon branch from main, e.g. `restore-<what>-<date>`, or an export) and note it in the
  commit or log; delete the restore branch after 7 days (owner 11-14, after the rotation outage).
- Standing-OK classes (owner 11-23, A137). Only these need no fresh question, and the owner is still told
  what shipped: (1) ledger-only pushes that touch just .jsonl logs/reads or docs (the ignore script skips their build);
  (2) a branch the owner has already approved by name for that day. Everything else (any code, audio, copy,
  api or config change; an extra commit on an approved branch) is a per-push AskUserQuestion with what ships,
  gate results, push time and the post-deploy check. Teammate sessions cannot approve any push.
- Standing push classes L1/L2/L3 (owner 11-27, confirmed by the owner in this session via AskUserQuestion; Factory's
  briefs/push-policy-2026-11-27.md describes them): L1 = a defect fix (bug, crash, layout, trust) with a test that fails
  on the old code, no new beacon words, no arm or read change, no he/es copy drop, no spend, no third party, no
  legal/privacy copy. L2 = test-only, tooling, docs, ledgers. L3 = new code whose flag defaults OFF with no behaviour
  change on any live path, no beacon words, no server/API change. Conditions: gates green on the exact tip, the 3 h
  gap and the pre-push hook, not in a freeze, rollback rule below, SHA sent to Factory within the hour, ledger entry
  'standing-OK L1/L2/L3'. Still a per-push AskUserQuestion: voice ships, image credits/LICENSE, an arm, beacon words,
  he/es changes, spend over a cap, switching a flag ON, kit pushes, freezes. The owner can revoke any class.
- Never disable Vercel Deployment Protection. Never print or commit secrets/OIDC tokens.
- Rollback rule (owner 11-23, A137): after every production push run
  `node ~/projects/site-factory/tools/post-deploy-check.mjs cde --log`. If it fails, revert the push
  (`git revert`, new commit, same push rules) within 30 min and tell the owner; fix on a branch afterwards.

## Standing rules
- Audio is Piper TTS: never claim "native speaker / native audio / דובר שפת אם".
- Band I (Ministry list): map it, don't copy it. Store only level flags on our own
  words, never the list or its order; keep ~10% "beyond Band I" words.
- Unit pages: ECB word lists only (facts). No ECB texts, art, layouts or logos, no
  implied affiliation; record the source URL per unit; never guess unlisted URLs.
  Never source lists from Quizlet, Wordwall or Scribd. No Cambridge name/styling.
- GA4 was removed (10-30); do not re-add it. www.google.com/g/collect stays blocked in CSP.
- No outreach and no directory/index submissions (pinging Google/IndexNow for our
  own URLs is fine).
- Public contact is info@childrendoenglish.com only. No testimonials unless real and consented.
- Never re-add words from the "Removed Words" list. Kids' content guardrails apply.
- Every word image records its source in scripts/IMAGE_SOURCES.json (title, file page, author, licence;
  `word-image-improver.mjs pick` writes it). /image-credits/ is built from it; src/__tests__/imageSources.test.js fails
  on a new image without one. Owner 11-04: CC BY / BY-SA photos must be credited.

- One visitor split test at a time (owner 12-22). Start one only when no other is open and traffic can show a result within
  4 weeks. Clear fixes ship without a test. None is open: the three of December ended with the rebuild (owner 12-25).

## Recurring checks (kit RECURRING.md, owner OK 11-04)
- On "status", "what next" or the start of a session: run
  `node ~/projects/shared/game-kit/tools/due.mjs cde` and put the overdue/due checks in the answer.
  Offer to run the session ones; remind once about the owner ones (never run those).
- After running one: `node ~/projects/shared/game-kit/tools/due.mjs cde --done=<id> --result=ok|found|skipped --note="…"`
  (appends to `.recurring-log.jsonl`, committed). No new crons, launchd jobs or routines.
- The optimizer's standing sections (tools/learning/standing-sections.mjs) cover the *-read checks.
- Kit gates (1.60+), one npm script each: `npm run kit:smoke | kit:hreflang | kit:tap | kit:lang | kit:contrast |
  kit:images | kit:audio | kit:creds` (live site; read-only). Kit sync: `node scripts/sync-game-kit.mjs --from-origin`.
  Dated follow-up reads: `.recurring-reads.jsonl` via `due.mjs cde --add-read=<id> --due=YYYY-MM-DD --what="…"`.

## Gotchas
- Hebrew RTL: wrap English words/names inside Hebrew text in `<bdi dir="ltr">` or
  `<span dir="ltr">`, and numbers too, or the line reorders.
- "/" is the hub, static (scripts/hub/, 12-25); the app is at /app (scripts/app-shell.mjs moves it after vite build; the dev
  server still opens the app at "/"). Which game takes which topic: ONE table, src/data/gameTopics.js; a new game also needs gameHub.js.
- Grades and first levels: ONE table, src/data/gameHub.js (`grades` = the true span, `levels`, `from` = where a new child of grade 3, 4
  or 5-6 starts). After a change: `node scripts/gen-grade-start.mjs` (writes public/games/grade-start.js; gradeStart.test.js fails when
  stale). No grade and grades 1-2 always start at level 1: that test walks every game for it.
- PWA: the SW serves the app shell only for an ALLOWLIST built from vercel.json
  rewrites (sw-routes.js). A new SPA route must be a vercel.json rewrite to /app/index.html.
- Sitemap is built by scanning dist/: a page written by writePage() is in the
  sitemap; a removed page needs a vercel.json 301.
- CSP forbids inline scripts/handlers on static pages; the postbuild validator fails
  the build if one slips in. Put page JS in public/*.js.
- New /api/land beacon events must be added to the LEARN_EVS whitelist (+ land.test.js).
