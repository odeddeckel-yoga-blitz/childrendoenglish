# Miss help: visitor-arm read (proposed, NOT registered)

12-06: the missed-word help arm (feat/arm-misshelp-1127, d29b5301) re-landed on origin/main as one commit on
feat/misshelp-arm-1206. Main has since shipped the L1 gloss (2afa1210, 7148a391, 432f44db) to EVERY device, so the
arm is now only the card; the gloss rule, its +1.5 s and its l1h / l1n events stay main's in both arms.

- Split: kit visitor arm, salt `misshelp` (src/utils/visitorArm.js, kit infra/arm-bit.js). Its own stored number
  (`kit_arm_misshelp`), orthogonal to `ladder` and `known`. arm 1 = the change, arm 0 = main, null (crawlers, our
  harness, ?internal=1, blocked storage) = main and never counted.
- arm 1 gets: after a miss (wrong tap or skip) in the word quizzes (Image, Word, Audio, ListenMatch, Daily Review,
  Today), a card under the options with the RIGHT answer's picture + word (src/components/MissHelp.jsx); on a repeat
  miss under he/es main's "word = gloss" line becomes the card's second layer (same rule, same +1.5 s). Small-phone
  scroll rule (owner 11-27): under 700 px tall the card scrolls in only from the 2nd miss in a quiz or with a gloss.
  Today's hear probe: on a miss the card carries the word (main's word line shows after a right answer only).
  No new time on a miss (main's 2.5 s miss beat), no new copy (existing picture, word and gloss), no accounts, no streak
  or score change, no upsell.
- arm 0 / uncounted: main byte for byte where tests can pin it (src/__tests__/missHelpArm.test.jsx: main's tracker
  copied verbatim, same hints / events / cde_l1h_pending over random multi-quiz runs in every arm; `<MissHelp>` renders
  main's `<L1Hint>` markup exactly). A COUNTED arm-0 device additionally keeps `cde_mh_pending` + `cde_misshelp_fn` and
  sends the read events below (nothing visible changes).
- Events (api/land.js, shapes pinned): `mhd @ miss|next ~a` (device funnel, once per device per step, arm required),
  `mhs @ image|word|audio|listen|review|today ~1` (a card shown, treatment only, arm required),
  `l1n_ok | l1n_no @ <word id>~a` (first try at a missed word's next encounter in a LATER quiz; every miss joins the
  list `cde_mh_pending`, both arms). main's plain `l1h @ <word>` / `l1n_ok | l1n_no @ <word>` (repeat-miss list) are
  unchanged and still sent by every device.
- Primary metric: next-encounter first-try accuracy l1n_ok / (ok+no) on the `~a` items, arm 1 vs 0 (answer-level,
  clustered by device: deff ≈ 2 assumed). Secondary: mhd next / miss (devices with a miss that met a missed word again).
  Guardrail: quiz_done / quiz_start per arm must not fall (the card adds no time).
- n (rough, from d29b5301's brief): 2,139 first-try misses / 28 d; ~40% met again in a later quiz → ~430 per arm per
  28 d, p ≈ 0.6 → MDE ≈ 13 pts @28 d, 9 pts @56 d; back ~250 devices/arm, p ≈ 0.35 → 12 / 8 pts. Recompute after 7 days.

Counts: `CDE_DATABASE_URL=… node tools/reads/misshelp-arm-counts.mjs --since=<ship day> [--metric=next|back|cards] --out=counts.json`,
then `node ~/projects/shared/game-kit/tools/reads.mjs cde verdict --id=arm-misshelp --counts=counts.json`.

```
{"id":"arm-misshelp","site":"cde","lane":"games","units":["app_word-quizzes"],"metric":"first try right at a missed word's next encounter in a later quiz, l1n_ok/(ok+no) on ~a items, arm 1 (miss card; gloss inside it) vs arm 0 (main); secondary mhd next/miss; guardrail quiz_done/quiz_start","split":"visitor-arm","salt":"misshelp","start":"<ship day>","min_days":20,"decide_by":"<ship day + 56 d>","status":"open","note":"power: ~430 next encounters/arm per 28 d (40% of 2,139 misses), p≈0.6, deff≈2 → MDE ≈ 13 pts @28 d, 9 pts @56 d; back ~250 devices/arm, p≈0.35 → 12 / 8 pts; counts: tools/reads/misshelp-arm-counts.mjs [--metric=back|cards]"}
```
