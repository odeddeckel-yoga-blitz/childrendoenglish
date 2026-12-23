#!/usr/bin/env node
// RECURRING data-silence (daily, scripted — cost plan, owner 11-07): a day with zero loads / game opens / quiz starts, or a
// drop >50% vs the same weekday. Burst days (loads or quiz starts > 4× the 21-day median, e.g. the 10-18/10-21 bot bursts) are left
// out of the baselines, so a burst no longer makes the next same-weekday look like a crash. Prints 'ok' or the flags.
// A2170 (12-21): the daily run flags only YESTERDAY (each dip once, not 7 times); `--days=7` re-reads a week after a missed run.
// A database or script failure prints "data-silence FAILED: ..." and exits 2, so a runner can log a failed run, not a finding
// (exit 0 = ok, 1 = flags found, 2 = the check itself could not run).
//   CDE_DATABASE_URL="$(neonctl connection-string --project-id delicate-hat-45485476)" node scripts/data-silence.mjs [--days=N]
import { neon } from '@neondatabase/serverless';
import { dbUrl } from './db-url.mjs';
import { silenceFlags } from './data-silence-core.mjs';

try {
  const arg = process.argv.find((a) => a.startsWith('--days='));
  const lastN = arg ? Math.max(1, Math.min(21, parseInt(arg.slice(7), 10) || 1)) : 1;
  const q = neon(dbUrl());
  const r = await q.query(`SELECT to_char(d, 'YYYY-MM-DD Dy') AS day, extract(dow from d)::int AS dow,
  COALESCE((SELECT sum(n) FROM cde_land WHERE day = d::date AND src NOT LIKE '%@%'), 0)::int AS loads,
  COALESCE((SELECT sum(n) FROM cde_learn WHERE day = d::date AND ev = 'g_open'), 0)::int AS gopen,
  COALESCE((SELECT sum(n) FROM cde_learn WHERE day = d::date AND ev = 'quiz_start'), 0)::int AS quiz
  FROM generate_series(CURRENT_DATE - 21, CURRENT_DATE - 1, interval '1 day') d ORDER BY d`, []);
  const { flags, burst } = silenceFlags(r, lastN);
  const last = r.at(-1);
  console.log(`data-silence (${lastN === 1 ? 'yesterday' : `last ${lastN} d`} ${last.day}, baselines 21 d): ` + (flags.length ? `${flags.length} flag(s)` : 'ok — no silent days, no >50% drops vs the same weekday') +
    (burst.size ? ` · burst days left out of baselines: ${[...burst].join(', ')}` : '') + ` · yesterday loads ${last.loads}, game opens ${last.gopen}, quizzes ${last.quiz}`);
  for (const f of flags) console.log('  ⚠ ' + f);
  process.exit(flags.length ? 1 : 0);   // due.mjs --run-scripts: exit 0 = ok
} catch (e) {
  console.log(`data-silence FAILED: ${String(e && e.message || e).split('\n')[0].slice(0, 200)}`);
  process.exit(2);
}
