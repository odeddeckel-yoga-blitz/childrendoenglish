// The real date each page last changed, for <lastmod> in the sitemap (owner 12-22, A2618). The sitemap said "today" for every page
// on every build. Vercel builds from a shallow clone, so the dates live in the repo: src/data/page-dates.json = { path: [hash, date] }.
//   hash = title, description, h1 and the page's text (scripts, year and the daily pick left out), as in tools/reads/locks.mjs
//   date = the day a changed text shipped, or null = not known (then the sitemap gives no date)
// Part of every release, after `npm run build`:  node scripts/page-dates.mjs update [--date=YYYY-MM-DD] [--dist=dir]
// `check` lists pages whose text is newer than the record (they get no date until updated); exit 1 when there are any.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fingerprint } from '../tools/reads/locks.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const DATES_FILE = join(ROOT, 'src', 'data', 'page-dates.json');
export const pageHash = (html) => createHash('sha256').update(fingerprint(html, 'seo') + fingerprint(html, 'pages')).digest('hex').slice(0, 12);
export const loadDates = (file = DATES_FILE) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {});

export function pagesOf(dist, dir = dist, out = {}) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) { if (!/^(images|audio|assets|thumbs|og)$/.test(f)) pagesOf(dist, p, out); } else if (f === 'index.html') {
      const rel = relative(dist, dir).replace(/\\/g, '/');
      out[rel ? `/${rel}/` : '/'] = pageHash(readFileSync(p, 'utf8'));
    }
  }
  return out;
}
/** The record after a release: same text keeps its date, new or changed text gets `date`, a page that is gone is dropped. */
export function updateDates(old, now, date) {
  return Object.fromEntries(Object.keys(now).sort().map((p) => [p, old[p]?.[0] === now[p] ? old[p] : [now[p], date]]));
}
/** The date to publish for a page: only when the record is about exactly this text. */
export const dateFor = (dates, path, hash) => (dates[path]?.[0] === hash ? dates[path][1] : null);

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1];
  const dist = arg('dist') || join(ROOT, 'dist'), old = loadDates(), now = pagesOf(dist);
  const changed = Object.keys(now).filter((p) => old[p]?.[0] !== now[p]);
  if (process.argv[2] === 'update') {
    const date = arg('date') === 'unknown' ? null : arg('date') || new Date().toISOString().slice(0, 10);
    const rows = Object.entries(updateDates(old, now, date)).map(([p, v]) => `${JSON.stringify(p)}: ${JSON.stringify(v)}`);
    writeFileSync(DATES_FILE, `{\n${rows.join(',\n')}\n}\n`);
    console.log(`page-dates: ${rows.length} pages, ${changed.length} set to ${date || 'no date'}`);
  } else {
    console.log(changed.length ? `page-dates: ${changed.length} page(s) newer than the record, e.g. ${changed.slice(0, 5).join(' ')} (node scripts/page-dates.mjs update)` : 'page-dates: up to date');
    process.exitCode = changed.length ? 1 : 0;
  }
}
