// Decodable-reader verifier (build-time tool, no AI, nothing generated).
// A story passes only if EVERY word is (a) in a Read It! phonics unit up to the story's `upTo`
// unit, or (b) in SIGHT_WORDS and flagged in the story's own `sight` list.
// Reports per story: pass/fail, offending words, and a level badge (the highest unit used).
//
// Pattern source: the Read It! LEVELS in public/games/read-it/game.js (read words + hear targets;
// the neighbour words in each hear triple belong to other units and are not counted).
// Usage: node scripts/verify-decodable.mjs   (exit 1 if any story fails)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const READ_IT = path.join(ROOT, 'public/games/read-it/game.js');

export const UNIT_LABELS = {
  a: 'short a', i: 'short i', o: 'short o', u: 'short u', e: 'short e',
  a_e: 'magic e: a_e', i_e: 'magic e: i_e', o_e: 'magic e: o_e (+ u_e)',
  sh_ch: 'digraphs: sh, ch', th_ck: 'digraphs: th, ck',
};

// Read It! units in game order: [{ id, words: Set }]. Parsed from the game file so the
// game stays the one source of truth (same shape the gameAudio test reads).
export function loadPhonicsUnits(src = fs.readFileSync(READ_IT, 'utf8')) {
  const units = [...src.matchAll(/\{id:'([a-z_]+)', read:\[([^\]]*)\], hear:\[(.*?)\]\]\}/g)].map((m) => {
    const read = [...m[2].matchAll(/'([a-z]+)'/g)].map((x) => x[1]);
    const targets = [...m[3].matchAll(/\['([a-z]+)'/g)].map((x) => x[1]);
    return { id: m[1], words: new Set([...read, ...targets]) };
  });
  if (!units.length) throw new Error(`verify-decodable: no Read It! LEVELS found in ${READ_IT}`);
  return units;
}

export const storyWords = (story) => story.text.join(' ').match(/[A-Za-z']+/g) || [];

// unit index for a lowercase word, or -1 (first unit in game order that lists it)
const unitOf = (units, w) => units.findIndex((u) => u.words.has(w));

export function verifyStory(story, { units, sightWords }) {
  const errors = [];
  const sightAll = new Set(sightWords.map((w) => w.toLowerCase()));
  const flagged = new Set((story.sight || []).map((w) => w.toLowerCase()));
  for (const w of flagged) if (!sightAll.has(w)) errors.push(`"${w}" is flagged as a sight word but is not in SIGHT_WORDS`);
  const upTo = units.findIndex((u) => u.id === story.upTo);
  if (upTo < 0) errors.push(`unknown upTo unit "${story.upTo}"`);

  const offending = [];
  let top = -1;
  for (const raw of storyWords(story)) {
    const w = raw.toLowerCase();
    const u = unitOf(units, w);
    if (u >= 0 && u <= upTo) { top = Math.max(top, u); continue; }
    if (flagged.has(w) && sightAll.has(w)) continue;
    let why;
    if (u > upTo && upTo >= 0) why = `unit ${units[u].id} is past upTo ${story.upTo}`;
    else if (sightAll.has(w)) why = 'sight word not flagged in this story';
    else why = 'not in any Read It! unit list or SIGHT_WORDS';
    if (!offending.some((o) => o.word === w)) offending.push({ word: w, why });
  }
  const badge = top < 0 ? null : { unit: units[top].id, n: top + 1, label: `Read It! unit ${top + 1}: ${UNIT_LABELS[units[top].id] || units[top].id}` };
  return { slug: story.slug, pass: !errors.length && !offending.length, offending, errors, badge };
}

export function verifyAll(stories, { sightWords, units = loadPhonicsUnits() }) {
  return stories.map((s) => verifyStory(s, { units, sightWords }));
}

async function main() {
  const { DECODABLE_READERS, SIGHT_WORDS } = await import(pathToFileURL(path.join(ROOT, 'src/data/decodableReaders.js')).href);
  const results = verifyAll(DECODABLE_READERS, { sightWords: SIGHT_WORDS });
  for (const r of results) {
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.slug}  [${r.badge ? r.badge.label : 'no unit words'}]`);
    for (const e of r.errors) console.log(`      error: ${e}`);
    for (const o of r.offending) console.log(`      off-pattern: ${o.word} (${o.why})`);
  }
  const failed = results.filter((r) => !r.pass).length;
  console.log(`${results.length - failed}/${results.length} stories decodable`);
  if (failed) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
