#!/usr/bin/env node
// Names a visitor must never meet, because they belong to somebody else. Three Blue Cats had a working title that is nearly the
// name of a children's television series; it must not come back in a page, a script, an address or a file name.
//   node scripts/validate-names.mjs dist     the last step of the build: exits 1 when the built site has one
// src/__tests__/siteNames.test.js runs the same check on everything the site is made from.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const FORBIDDEN = [/word[\s_-]*world/i];
const TEXT = /\.(html?|m?jsx?|css|json|txt|xml|svg|webmanifest|map|md|py)$/i;

/** ["file: what was found"] for every file under the given folders and files, by its path and, for text, by what is in it. */
export function badNames(roots, skip = /(^|\/)(node_modules|__tests__)(\/|$)/) {
  const bad = [];
  const look = (p) => {
    if (skip.test(p)) return;
    for (const re of FORBIDDEN) if (re.test(p)) bad.push(`${p}: the file name`);
    if (!TEXT.test(p)) return;
    const s = readFileSync(p, 'utf8');
    for (const re of FORBIDDEN) { const m = s.match(re); if (m) bad.push(`${p}: "${s.slice(Math.max(0, m.index - 30), m.index + 40).replace(/\s+/g, ' ')}"`); }
  };
  const walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) { if (!skip.test(p)) walk(p); } else look(p); } };
  for (const r of roots) { if (!existsSync(r)) throw new Error(`${r} is not there`); if (/\.[a-z0-9]+$/i.test(r)) look(r); else walk(r); }
  return bad;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const roots = process.argv.slice(2), bad = badNames(roots);
  if (!roots.length) throw new Error('which folder?');
  if (bad.length) { console.error(`✗ a name that is not ours (${bad.length}):\n  ${bad.slice(0, 20).join('\n  ')}`); process.exit(1); }
  console.log(`✓ no forbidden name in ${roots.join(', ')}`);
}
