#!/usr/bin/env node
// Miss help split by DEVICE (src/utils/l1Hint.js + MissHelp.jsx, kit arm-bit salt 'misshelp'): counts rows for the kit
// read ledger (`reads.mjs cde verdict --counts=<file>`, split visitor-arm → a post-only A/B). Same row shape and style as
// misshelp-arm-counts.mjs:
//   {unit, day, arm, phase, n, k}
//   unit  = the interface language (en | he | es | ar), so the read can pool or split by language
//   arm   = 0 control (main: the gloss line only) | 1 treatment (the miss card + the gloss in it), from the ~0 / ~1 suffix
//   metric (METRICS below; n / k are sums of <ev> @ <base item> tallies, base '*' = any item of that event):
//     next  = the first try at a missed word's next encounter in a LATER quiz: n = l1n ok + no, k = l1n ok (answer-level,
//             clustered by device: read with a design effect; the default). Only the ~a items: main's plain l1n_* (the
//             repeat-miss list of the L1 hint) are not this read.
//     back  = devices with a miss that met a missed word again in a later quiz: n = mhd miss, k = mhd next (once per
//             device each)
//     cards = miss cards shown per device with a miss: n = mhd miss, k = mhs (any surface; treatment only, a descriptor)
//   phase = post (a visitor-arm read is randomised, no pre window)
// A device's k can fall on a later day than its n, so a day's k may exceed its n: pool the window (reads.mjs does).
// Uncounted devices (crawlers, owner, blocked storage) send none of these suffixed events.
//   CDE_DATABASE_URL="$(neonctl connection-string --project-id delicate-hat-45485476)" \
//     node tools/reads/misshelp-arm-counts.mjs --since=YYYY-MM-DD [--metric=next|back|cards] [--out=file]
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const METRICS = {
  next: { n: [['l1n_ok', '*'], ['l1n_no', '*']], k: [['l1n_ok', '*']] },
  back: { n: [['mhd', 'miss']], k: [['mhd', 'next']] },
  cards: { n: [['mhd', 'miss']], k: [['mhs', '*']] },
};
export const EVENTS = ['l1n_ok', 'l1n_no', 'mhd', 'mhs'];
const ARMED = /^(.*)~([01])$/;
const hit = (list, ev, base) => list.some(([e, b]) => e === ev && (b === '*' || b === base));

// tallies: [{day, ev, item, lang, n}] → rows (one per day × language × arm)
export function toArmRows(tallies, { metric = 'next' } = {}) {
  const m = METRICS[metric];
  if (!m) throw new Error(`misshelp-arm-counts: no metric ${metric}`);
  const by = new Map();
  for (const t of tallies) {
    const x = ARMED.exec(t.item || '');
    if (!x) continue;
    const [, base, armS] = x;
    const isN = hit(m.n, t.ev, base), isK = hit(m.k, t.ev, base);
    if (!isN && !isK) continue;
    const arm = Number(armS);
    const key = `${t.day}|${t.lang}|${arm}`;
    const r = by.get(key) || { unit: t.lang || 'en', day: t.day, arm, phase: 'post', n: 0, k: 0 };
    if (isN) r.n += t.n;
    if (isK) r.k += t.n;
    by.set(key, r);
  }
  return [...by.values()].sort((a, b) => a.day.localeCompare(b.day) || a.unit.localeCompare(b.unit) || a.arm - b.arm);
}

// per-arm totals of every metric (stderr summary): { 0: { name: {n, k} }, 1: {...} }
export function armTotals(tallies) {
  const out = { 0: {}, 1: {} };
  for (const name of Object.keys(METRICS)) {
    for (const r of toArmRows(tallies, { metric: name })) {
      const o = (out[r.arm][name] ||= { n: 0, k: 0 });
      o.n += r.n; o.k += r.k;
    }
  }
  return out;
}

async function main(argv) {
  const arg = (k) => { const a = argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : null; };
  const since = arg('since'), metric = arg('metric') || 'next';
  if (!since || !/^\d{4}-\d{2}-\d{2}$/.test(since)) { console.error('misshelp-arm-counts: need --since=YYYY-MM-DD (the ship day)'); return 2; }
  if (!METRICS[metric]) { console.error(`misshelp-arm-counts: --metric must be one of ${Object.keys(METRICS).join('|')}`); return 2; }
  const url = process.env.CDE_DATABASE_URL;
  if (!url) { console.error('misshelp-arm-counts: set CDE_DATABASE_URL (neonctl connection-string --project-id delicate-hat-45485476)'); return 2; }
  const { neon } = await import('@neondatabase/serverless');
  const q = neon(url);
  const tallies = await q.query(`SELECT to_char(day, 'YYYY-MM-DD') AS day, ev, item, lang, sum(n)::int AS n FROM cde_learn
    WHERE day >= $1::date AND day < CURRENT_DATE AND ev = ANY($2::text[]) AND item ~ '~[01]$'
    GROUP BY day, ev, item, lang`, [since, EVENTS]);
  const rows = toArmRows(tallies, { metric });
  const out = arg('out');
  if (out) writeFileSync(out, JSON.stringify(rows, null, 1) + '\n'); else console.log(JSON.stringify(rows));
  const tot = armTotals(tallies);
  const line = (a) => Object.entries(tot[a]).map(([k, v]) => `${k} ${v.k}/${v.n}`).join(' · ') || '(none)';
  console.error(`misshelp-arm-counts (full days ${since}…yesterday, metric ${metric})\n  ctrl  ${line(0)}\n  treat ${line(1)}${out ? `\n  → ${out}` : ''}`);
  return 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).then((c) => { process.exitCode = c; });
