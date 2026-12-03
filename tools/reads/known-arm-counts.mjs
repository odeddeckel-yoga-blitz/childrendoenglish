#!/usr/bin/env node
// Known-on-two-days split by DEVICE (src/utils/visitorArm.js + knownTally.js, kit arm-bit salt 'known'): counts rows for
// the kit read ledger (`reads.mjs cde verdict --counts=<file>`, split visitor-arm → a post-only A/B). Same row shape and
// style as ladder-arm-counts.mjs (the ladder split keeps its own script):
//   {unit, day, arm, phase, n, k}
//   unit  = the interface language (en | he | es | ar), so the read can pool or split by language
//   arm   = 0 control (main's rule) | 1 treatment (known on two days, wpV 2), from the ~0 / ~1 item suffix
//   metric (METRICS below; n / k are sums of <ev> @ <base item> tallies, base '*' = any item of that event):
//     acc = later-day first tries right: n = kna ok + no, k = kna ok (answer-level, clustered by device: read with a
//           design effect; the default)
//     ret = devices that came back to a word met on an earlier day: n = knd ans, k = knd ret (once per device each)
//     wkn = words that became known per answering device: n = knd ans, k = wkn (any bucket; treatment only, a descriptor)
//   phase = post (a visitor-arm read is randomised, no pre window)
// A device's k can fall on a later day than its n, so a day's k may exceed its n: pool the window (reads.mjs does).
// Uncounted devices (crawlers, owner, blocked storage) send none of these events.
//   CDE_DATABASE_URL="$(neonctl connection-string --project-id delicate-hat-45485476)" \
//     node tools/reads/known-arm-counts.mjs --since=YYYY-MM-DD [--metric=acc|ret|wkn] [--out=file]
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const METRICS = {
  acc: { n: [['kna', 'ok'], ['kna', 'no']], k: [['kna', 'ok']] },
  ret: { n: [['knd', 'ans']], k: [['knd', 'ret']] },
  wkn: { n: [['knd', 'ans']], k: [['wkn', '*']] },
};
export const EVENTS = ['kna', 'knd', 'wkn'];
const ARMED = /^(.*)~([01])$/;
const hit = (list, ev, base) => list.some(([e, b]) => e === ev && (b === '*' || b === base));

// tallies: [{day, ev, item, lang, n}] → rows (one per day × language × arm)
export function toArmRows(tallies, { metric = 'acc' } = {}) {
  const m = METRICS[metric];
  if (!m) throw new Error(`known-arm-counts: no metric ${metric}`);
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
  const since = arg('since'), metric = arg('metric') || 'acc';
  if (!since || !/^\d{4}-\d{2}-\d{2}$/.test(since)) { console.error('known-arm-counts: need --since=YYYY-MM-DD (the ship day)'); return 2; }
  if (!METRICS[metric]) { console.error(`known-arm-counts: --metric must be one of ${Object.keys(METRICS).join('|')}`); return 2; }
  const url = process.env.CDE_DATABASE_URL;
  if (!url) { console.error('known-arm-counts: set CDE_DATABASE_URL (neonctl connection-string --project-id delicate-hat-45485476)'); return 2; }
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
  console.error(`known-arm-counts (full days ${since}…yesterday, metric ${metric})\n  ctrl  ${line(0)}\n  treat ${line(1)}${out ? `\n  → ${out}` : ''}`);
  return 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).then((c) => { process.exitCode = c; });
