#!/usr/bin/env node
// Data check before the daily job commits (A2877): GitHub starts no CI on a push made with the workflow's own token, so
// the picks of 12-23 (841508f3) went live untested. Plain node, no dev packages. Prints each problem, exit 1 = do not commit.
//   node tools/spotlight/check.mjs
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const isDate = (t) => typeof t === 'string' && Number.isFinite(Date.parse(t));
const count = (n) => Number.isInteger(n) && n >= 0;

/** files(path under public/) → size in bytes, 0 when missing. prev = the committed statistics (null = no comparison). */
export function checkSpotlight({ spot, stats, prevStats = null, flags, words, games, fileSize, now }) {
  const bad = [];
  const late = now + 3600000;   // an hour of clock difference
  const w = words.find((x) => x.id === spot?.word?.id);
  if (!w) bad.push(`spotlight word "${spot?.word?.id}" is not one of our words`);
  else {
    for (const [k, v] of [['word', w.word], ['category', w.category], ['he', w.hebrewTranslation], ['image', w.imageUrl]]) if (spot.word[k] !== v) bad.push(`spotlight word ${w.id}: ${k} is "${spot.word[k]}", our list says "${v}"`);
    for (const f of [w.imageUrl, `/audio/${w.id}.mp3`]) if (fileSize(f) < 500) bad.push(`spotlight word ${w.id}: ${f} is missing or empty`);
  }
  const g = games.find((x) => x.id === spot?.game?.id);
  if (!g) bad.push(`spotlight game "${spot?.game?.id}" is not one of the spotlight games`);
  else {
    if (spot.game.name !== g.name) bad.push(`spotlight game ${g.id}: name is "${spot.game.name}", our list says "${g.name}"`);
    if (fileSize(`/games/${g.id}/index.html`) < 500) bad.push(`spotlight game ${g.id}: its page is missing`);
  }
  for (const lane of ['word', 'game']) if (!isDate(spot?.[lane]?.since) || Date.parse(spot[lane].since) > late) bad.push(`spotlight ${lane}: since is not a past date`);
  if (!Array.isArray(spot?.history) || spot.history.some((h) => !['word', 'game'].includes(h?.lane) || !h.to || !isDate(h.at))) bad.push('spotlight history has a broken entry');

  if (!isDate(stats?.generatedAt) || Date.parse(stats.generatedAt) > late) bad.push('statistics: generatedAt is not a past date');
  const ids = Object.keys(stats?.words || {});
  const broken = ids.filter((id) => !Array.isArray(stats.words[id]) || !stats.words[id].slice(0, 2).every(count) || stats.words[id].length < 2 || stats.words[id][1] > stats.words[id][0]);
  if (broken.length) bad.push(`statistics: ${broken.length} word(s) with impossible counts, e.g. ${broken[0]}`);
  const gb = Object.entries(stats?.games || {}).filter(([, x]) => ![x?.opens, x?.lvl, x?.cmp].every(count));
  if (gb.length) bad.push(`statistics: game ${gb[0][0]} has impossible counts`);
  // half the words gone in one night = a failed read, not children who stopped
  const before = Object.keys(prevStats?.words || {}).length;
  if (ids.length === 0 || ids.length < before / 2) bad.push(`statistics: ${ids.length} words, ${before} before`);

  if (!Array.isArray(flags) || flags.some((f) => !['word', 'game'].includes(f?.lane) || !f.id || !isDate(f.at))) bad.push('flags.json has a broken entry');
  return bad;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { execFileSync } = await import('node:child_process');
  const REPO = join(dirname(fileURLToPath(import.meta.url)), '../..');
  const json = (f) => JSON.parse(readFileSync(join(REPO, f), 'utf8'));
  let bad;
  try {
    const { WORDS } = await import('../../src/data/words.js');
    const { SPOTLIGHT_GAMES } = await import('../../src/data/arcadeGames.js');
    let prevStats = null;
    try { prevStats = JSON.parse(execFileSync('git', ['show', 'HEAD:src/data/cde-stats.json'], { cwd: REPO, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] })); } catch { /* no committed copy: nothing to compare */ }
    const fileSize = (p) => { const f = join(REPO, 'public', p); return existsSync(f) ? statSync(f).size : 0; };
    bad = checkSpotlight({ spot: json('src/data/spotlight.json'), stats: json('src/data/cde-stats.json'), prevStats, flags: json('tools/spotlight/flags.json'), words: WORDS, games: SPOTLIGHT_GAMES, fileSize, now: Date.now() });
  } catch (e) { bad = [`a file could not be read: ${e.message}`]; }
  for (const b of bad) console.log(`✗ ${b}`);
  console.log(bad.length ? `spotlight check: ${bad.length} problem(s), nothing is committed, yesterday's card stays` : 'spotlight check: ok');
  process.exit(bad.length ? 1 : 0);
}
