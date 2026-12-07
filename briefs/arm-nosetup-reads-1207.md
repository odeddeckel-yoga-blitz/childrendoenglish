# No-setup door: visitor-arm read (proposed, NOT registered)

Branch feat/nosetup-arm-1207 (dark: `NOSETUP_ARM_ON = false` in src/utils/noSetupGame.js). Builds on c078cdeb (the door,
`?nosetup=1` preview, en/he/es strings already on main). Switching the flag on is its own push with its own owner OK.

- Split: kit visitor arm, salt `nosetup` (src/utils/visitorArm.js, kit infra/arm-bit.js), its own stored number
  (`kit_arm_nosetup`), so it is orthogonal to `ladder` and `known` (visitorArm.test: χ² over 4,000 fresh devices).
  50/50 by device, sticky. arm 1 = the first-visit landing (no player on this device) shows the door to Word Zapper on
  the ten starter words; arm 0 = no door, main's landing byte for byte; null (crawlers, our harness, ?internal=1,
  blocked storage) = no door and never counted. Flag off: the arm is never read, nothing is sent, the door is
  preview-only (as on main).
- Guardrails: no account, no upsell, no streak logic touched; the door is an extra link, the Start button is unchanged.
- Events (api/land.js, arm suffix REQUIRED, shapes pinned), each once per device:
  - `nsd @ land~a`: a counted device saw the first-visit landing (both arms; the denominator).
  - `nsd @ tap~1`: it tapped the door (arm 1 only).
  - `nsf @ app|door|page ~a`: its FIRST answered question after that landing. app = a quiz answer in the app
    (ok | no, not a skip); door = Word Zapper after a door tap; page = any other page or game that records a word result
    (public/word-mem.js CDE_WORD: Word Zapper, Spelling Forge, Category Conveyor, Picture Bingo, Missing Letter, the
    readings, unit practice, word-page mini-quizzes). Only a device whose funnel (`cde_nosetup_fn`) has `land` sends it.
- Primary metric: first-answer share = nsf (any where) / nsd land, arm 1 vs arm 0 (device level, no design effect).
  Descriptors: door tap share (arm 1), and where the first answer was (app | door | page) per arm.
  Guardrail: the app share (nsf app / land) in arm 1 is read next to arm 0's; a door that only moves kids away from the
  app without raising the total is a loss (no player, no word memory beyond the device inbox).
- Known blind spot: a first answer in a game that does not call CDE_WORD (most arcade games) is not counted in either
  arm. The door's own game is covered, so arm 1 may gain a little from moving kids from uncovered games to a covered
  one. Read `page` in both arms to size it.
- n (rough, 11-12..11-27: 322 devices saw player-create in 16 d): first-visit landing devices maybe ~25/day →
  ~350 per arm per 28 d; p ≈ 0.4 → MDE ≈ 10 pts @28 d, 7 pts @56 d. Recompute after 7 days with the real nsd land.

Counts: `CDE_DATABASE_URL=… node tools/reads/nosetup-arm-counts.mjs --since=<ship day> [--metric=ans|tap|app|door|page] --out=counts.json`,
then `node ~/projects/shared/game-kit/tools/reads.mjs cde verdict --id=arm-nosetup --counts=counts.json`.

```
{"id":"arm-nosetup","site":"cde","lane":"games","units":["app_landing"],"metric":"first-answer share of first-visit landing devices nsf/nsd land, arm 1 (no-setup door to Word Zapper) vs arm 0 (main's landing); descriptors nsd tap/land (arm 1), nsf app|door|page per arm; guardrail app share must not drop without a total gain","split":"visitor-arm","salt":"nosetup","start":"<ship day>","min_days":20,"decide_by":"<ship day + 56 d>","status":"open","note":"power: ~350 landing devices/arm per 28 d, p≈0.4 → MDE ≈ 10 pts @28 d, 7 pts @56 d; counts: tools/reads/nosetup-arm-counts.mjs [--metric=tap|app|door|page]"}
```
