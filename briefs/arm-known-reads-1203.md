# Known on two days: visitor-arm read (proposed, NOT registered)

Owner 12-03: the known-rule arm ships ALONE on origin/main (the locks arm does not ship). Branch feat/known-arm-1203,
rebuilt from feat/arm-known-1127 (f57a754b) without the locks commit (07e8aa08).

- Split: kit visitor arm, salt `known` (src/utils/visitorArm.js, kit infra/arm-bit.js). Its own stored number
  (`kit_arm_known`), so it is orthogonal to the ladder split (`kit_arm_ladder`; visitorArm.test: fixed numbers + χ² over
  4,000 fresh devices). arm 1 = the change, arm 0 = today's behaviour, null (crawlers, our harness, ?internal=1, blocked
  storage) = today's behaviour and never counted.
- arm 1 gets: known = first-try right on two different local days; the review interval steps up at most once a day;
  stats.wpV 2 (the saved blob migrated on load: interval >= 14 → known, li = old interval); lesson completion,
  dashboards, map ●, the 50-word badge and masteredCount read "known".
- arm 0 / uncounted: main's rule byte for byte (src/__tests__/knownControlParity.test.js, knownTwoDays.test "arm 0 and
  uncounted"): no rd / known / ud / li fields, no wpV, no migration, the map ● from wordMap.
- Edge: a device that was arm 1 and later becomes uncounted (the owner sets ?internal=1 on it) reads its v2 cards with
  main's rule (interval >= 14). Only the owner's own devices can do that; no data is lost.
- Events (api/land.js, arm suffix REQUIRED, shapes pinned): `knd @ ans|ret ~a` (device funnel, once per device per step,
  both arms), `kna @ ok|no ~a` (first try at a word last answered on an EARLIER local day, both arms, no word id),
  `wkn @ n1|n2-5|n6-10|n11-25|n26-50|n51-100|n101p ~1` (a word became known, treatment only).
- Primary metric: later-day first-try accuracy kna ok / (ok+no), arm 1 vs 0 (answer-level, clustered by device: read with
  a design effect, deff ≈ 3 assumed). Secondary: knd ret / ans. Guardrail: accuracy must not drop > 5 pts.
- n (rough, from cde-stats 28 d to 11-25: 11,662 first-try answers): later-day re-encounters maybe 15% → ~900 per arm
  per 28 d, p ≈ 0.75 → MDE ≈ 10 pts @28 d, 7 pts @56 d; ret ~450 devices/arm, p ≈ 0.12 → 6 / 4 pts. Recompute after
  7 days with the real n.

Counts: `CDE_DATABASE_URL=… node tools/reads/known-arm-counts.mjs --since=<ship day> [--metric=acc|ret|wkn] --out=counts.json`,
then `node ~/projects/shared/game-kit/tools/reads.mjs cde verdict --id=arm-known --counts=counts.json`.

```
{"id":"arm-known","site":"cde","lane":"games","units":["app_word-progress"],"metric":"later-day first-try accuracy kna ok/(ok+no), arm 1 (known on two days, wpV 2) vs arm 0 (main's rule); secondary knd ret/ans; guardrail acc −5 pts","split":"visitor-arm","salt":"known","start":"<ship day>","min_days":20,"decide_by":"<ship day + 56 d>","status":"open","note":"power: ~900 later-day first tries/arm per 28 d, p≈0.75, deff≈3 → MDE ≈ 10 pts @28 d, 7 pts @56 d; ret ~450 devices/arm, p≈0.12 → 6 / 4 pts; counts: tools/reads/known-arm-counts.mjs [--metric=ret|wkn]"}
```
