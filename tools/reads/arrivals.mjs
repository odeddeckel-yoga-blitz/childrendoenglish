#!/usr/bin/env node
// Where the visitors of each game, topic page and list of games come from (the daily total "arr", public/land-beacon.js).
// Reads rows of cde_learn that were exported before, as JSON: [{day, ev, item, lang, n}]. It opens no database and writes
// no file. Counted are page loads with a real tap or key press that is not on a link, so a class on one link is many.
//   node tools/reads/arrivals.mjs <rows.json|-> [--from=YYYY-MM-DD] [--to=YYYY-MM-DD]
// The rows: SELECT to_char(day, 'YYYY-MM-DD') AS day, ev, item, lang, n::int AS n FROM cde_learn WHERE ev = 'arr'
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const SOURCES = { ai: 'assistant', seo: 'search', direct: 'direct', external: 'other site' };

/** rows → [{ page, ai, seo, direct, external, total }], the most visited page first. from and to are included. */
export function arrivals(rows, { from = '', to = '9999-12-31' } = {}) {
  const by = new Map();
  for (const r of rows) {
    const day = String(r.day).slice(0, 10), [src, page] = String(r.item).split('@');
    if (r.ev !== 'arr' || !page || !Object.hasOwn(SOURCES, src) || day < from || day > to) continue;
    const line = by.get(page) || { page, ai: 0, seo: 0, direct: 0, external: 0, total: 0 };
    line[src] += Number(r.n); line.total += Number(r.n);
    by.set(page, line);
  }
  return [...by.values()].sort((a, b) => b.total - a.total || a.page.localeCompare(b.page));
}

export function report(rows, period = {}) {
  const lines = arrivals(rows, period), keys = [...Object.keys(SOURCES), 'total'];
  if (!lines.length) return 'No arrivals in this period.';
  const all = { page: 'all' };
  for (const k of keys) all[k] = lines.reduce((s, x) => s + x[k], 0);
  const row = (name, cells) => `${name.padEnd(26)}${cells.map((c) => String(c).padStart(12)).join('')}`;
  return [row('page', [...Object.values(SOURCES), 'total']), ...[...lines, all].map((x) => row(x.page, keys.map((k) => x[k])))].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), file = args.find((a) => !a.startsWith('--'));
  const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const bad = ['from', 'to'].filter((k) => opt(k) !== undefined && !/^\d{4}-\d\d-\d\d$/.test(opt(k)));
  if (!file || bad.length) {
    console.error('usage: arrivals.mjs <rows.json|-> [--from=YYYY-MM-DD] [--to=YYYY-MM-DD]');
    process.exit(2);
  }
  console.log(report(JSON.parse(readFileSync(file === '-' ? 0 : file, 'utf8')), { from: opt('from'), to: opt('to') }));
}
