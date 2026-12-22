// Which pages to tell Bing about after a verified push (owner 11-16 and 12-22, A2697), written one per line for indexnow-deploy.mjs:
//   new in the live sitemap since the last run; a new real <lastmod> date; a word, title or game changed (seo-url-map.mjs).
// Left out: pages held by an open read (reads.jsonl on origin/main) and pages not in the live sitemap (test pages, removed pages).
// The <lastmod> is ignored while one date covers most of the sitemap: until page-dates.json ships, every page carries the build day.
//   node tools/seo/indexnow-pages.mjs --state=<dir> --out=<file>   list only: sends nothing, changes nothing in <dir>
//   node tools/seo/indexnow-pages.mjs --state=<dir> --done         after a real run: remember this sitemap and commit
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { pageKey } from '../reads/locks.mjs';

const SITE = 'https://childrendoenglish.com';

/** Units of the reads that are open now (the last status row of an id counts). */
export function heldUnits(jsonl) {
  const reads = new Map();
  for (const line of jsonl.split('\n')) {
    let r; try { r = JSON.parse(line); } catch { continue; }
    if (r?.id) reads.set(r.id, { ...reads.get(r.id), ...r });
  }
  return [...reads.values()].filter((r) => r.status === 'open').flatMap((r) => r.units || []);
}
const isHeld = (units, url) => { const k = pageKey(new URL(url).pathname); return units.some((u) => (u.endsWith('*') ? k.startsWith(u.slice(0, -1)) : k === u)); };

/** before / now: Map(url → lastmod). named: urls from seo-url-map. → { send, held, notLive } */
export function choosePages({ before, now, named = [], held = [] }) {
  const per = {};
  for (const d of now.values()) if (d) per[d] = (per[d] || 0) + 1;
  const stamp = Object.keys(per).find((d) => per[d] > now.size / 2);
  const added = [], dated = [];
  for (const [u, d] of now) {
    if (!before.has(u)) added.push(u);
    else if (d && d !== stamp && d > (before.get(u) || '') && before.get(u)) dated.push(u);
  }
  const all = [...new Set([...added, ...named, ...dated])];
  const live = all.filter((u) => now.has(u));
  return { send: live.filter((u) => !isHeld(held, u)), held: live.filter((u) => isHeld(held, u)), notLive: all.filter((u) => !now.has(u)) };
}

async function main() {
  const { gitChangedFiles, filesToUrls, parseSitemap } = await import('./indexnow-deploy.mjs');
  const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const dir = arg('state'); if (!dir) throw new Error('--state=<dir> is needed');
  const smFile = join(dir, 'indexnow-sitemap.xml'), shaFile = join(dir, 'indexnow-commit');
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 26 });
  const res = await fetch(`${SITE}/sitemap.xml`, { headers: { 'cache-control': 'no-cache' } });
  const xml = await res.text(), now = parseSitemap(xml);
  if (!res.ok || now.size < 500) throw new Error(`live sitemap looks wrong: HTTP ${res.status}, ${now.size} pages`);
  const head = git('rev-parse', 'origin/main').trim();
  if (process.argv.includes('--done')) { mkdirSync(dir, { recursive: true }); writeFileSync(smFile, xml); writeFileSync(shaFile, head + '\n'); return; }
  if (!existsSync(smFile) || !existsSync(shaFile)) throw new Error(`no earlier run in ${dir}: start with --done on the day before a push`);
  const range = `${readFileSync(shaFile, 'utf8').trim()}..${head}`;
  process.argv.push('--git-range', range); // seo-url-map.mjs reads the range from the command line
  const { default: map } = await import('./seo-url-map.mjs');
  const named = filesToUrls(gitChangedFiles(range), map);
  const r = choosePages({ before: parseSitemap(readFileSync(smFile, 'utf8')), now, named, held: heldUnits(git('show', 'origin/main:reads.jsonl')) });
  for (const u of r.held) console.log(`  held by a test: ${u}`);
  for (const u of r.notLive) console.log(`  not in the live sitemap: ${u}`);
  writeFileSync(arg('out'), r.send.join('\n') + '\n');
  console.log(`indexnow-pages ${range.slice(0, 8)}..${head.slice(0, 8)}: ${r.send.length} to tell, ${r.held.length} held, ${r.notLive.length} not live`);
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main().catch((e) => { console.error('indexnow-pages:', e.message, '(nothing sent)'); process.exit(1); });
