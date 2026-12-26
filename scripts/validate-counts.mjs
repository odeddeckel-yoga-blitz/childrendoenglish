#!/usr/bin/env node
// No text a person reads may name another number of practice steps or of games than the data has. The steps of the practice app
// went from 11 to 5, and the pages about them and the app itself went on saying 11.
//   node scripts/validate-counts.mjs dist     near the end of the build: every built page, and the app's texts in three languages
// The numbers: LADDER and BONUS (src/utils/learningCycle.js), the games of src/data/arcadeGames.js. siteCounts.test.js tests it.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LADDER, BONUS } from '../src/utils/learningCycle.js';
import { SPOTLIGHT_GAMES, HUB_ONLY_GAMES } from '../src/data/arcadeGames.js';
import { t } from '../src/utils/i18n.js';
import HE from '../src/utils/i18n-he.js';
import ES from '../src/utils/i18n-es.js';

export const DATA = { steps: LADDER.length, bonus: BONUS.length, games: SPOTLIGHT_GAMES.length + HUB_ONLY_GAMES.length };
// Places that may go on saying 11 steps for a while. None now; the check fails when a place named here is right by then.
export const WAITING = [];

const WORDS = {};
const list = (s) => s.split(' ').forEach((w, i) => { for (const x of w.split('/')) WORDS[x] = i + 2; });
list('two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty');
list('dos tres cuatro cinco seis siete ocho nueve diez once doce');
list('שני/שתי שלושה/שלוש ארבעה/ארבע חמישה/חמש שישה/שש שבעה/שבע שמונה תשעה/תשע עשרה/עשר');
WORDS['עשרים'] = 20;
const value = (s) => WORDS[s.toLowerCase()] ?? Number(s);
const NUM = `(?<![\\p{L}\\d.,:%{-])(\\d{1,3}|${Object.keys(WORDS).join('|')})`;
const STEP = new RegExp(`${NUM}[- ]?((?:optional |short |bonus |easy |simple |guided |practice )*)(?:steps?|ה?שלבים|שלבי|pasos)(?![\\p{L}])`, 'giu');
const HE_STEP = /ה?שלבים (\d{1,2})(?!\d|[–-]\d)/gu;
const GAME = new RegExp(`${NUM} (?:(?:free|quick|arcade|fun|online|word|vocabulary|english|different|small) )*(?:games?|משחקי|משחקים|juegos?)(?![\\p{L}])`, 'giu');
// a sentence about the practice app's steps (not the steps of a how-to, a staircase or the stages of the readings)
const PRACTICE = /ladder|practi[cs]e|group of \d+ words|every word|סולם|תרגול|קבוצה של|escalera|pr[aá]ctica|grupo de/iu;
// a sentence that speaks of all the games ("5 games" beside a topic or a skill is another count, and is checked where it is made)
const ALL_GAMES = /\b(all|there are|has|have|with|and)\b[^.]*$|\bfree\b|\bquick\b|arcade|^\s*\d+ (?:word )?games(?: with|,)|יש |כל |\bhay\b|todos|gratis|ארקייד|בחינם/iu;

/** ["what the text says, what the data has"] for one text. */
export function countProblems(text, d = DATA) {
  const bad = [];
  for (const line of text.split(/\n|(?<=[.!?])\s+/)) {
    const steps = [...line.matchAll(STEP), ...line.matchAll(HE_STEP)];
    for (const m of steps) {
      if (!PRACTICE.test(line)) continue;
      const right = /bonus|optional/i.test(m[2] || '') || /בונוס|opcional/iu.test(line.slice(m.index, m.index + 40)) ? d.bonus : d.steps;
      if (value(m[1]) !== right) bad.push(`"${m[0].trim()}" of practice, the data has ${right}: ${line.trim().slice(0, 110)}`);
    }
    for (const m of line.matchAll(GAME)) {
      if (!ALL_GAMES.test(line.slice(0, m.index)) && !ALL_GAMES.test(m[0]) && !ALL_GAMES.test(line.slice(m.index))) continue;
      if (value(m[1]) !== d.games && !/\b(play|won|lost|win|three marbles)\b/i.test(line)) bad.push(`"${m[0].trim()}", the data has ${d.games}: ${line.trim().slice(0, 110)}`);
    }
  }
  return bad;
}

/** What a page says to people and to search engines, one block a line. */
export function pageText(html) {
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1].replace(/","|":"|":\[|\{|\}/g, '\n'));
  const attrs = [...html.matchAll(/\b(?:content|alt|aria-label|title)="([^"]*)"/g)].map((m) => m[1]);
  // a figure and its label are two blocks on the page and one statement to the reader
  const body = html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' ').replace(/(class="stat-num">[^<]*)<\/div>\s*<div class="stat-label">/g, '$1 ').replace(/<\/?(?:a|b|bdi|em|i|span|small|strong|time)\b[^>]*>/g, '').replace(/\s*\n\s*/g, ' ').replace(/<[^>]+>/g, '\n');
  return [body, ...attrs, ...ld].join('\n').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&mdash;/g, '—');
}

/** The app's own texts; {{steps}} and the like are filled from the data when they are shown. */
export const appTexts = () => ({ en: Object.fromEntries(Object.keys(HE).map((k) => [k, t(k, 'en')])), he: HE, es: ES });
export const appProblems = (d = DATA) => Object.entries(appTexts()).flatMap(([lang, table]) => countProblems(Object.values(table).filter((v) => typeof v === 'string').join('\n'), d).map((x) => [`app texts ${lang}`, x]));

/** [[place, what is wrong]] for every page of a built site. */
export function siteProblems(dist, d = DATA) {
  const out = [];
  const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.html')) for (const x of new Set(countProblems(pageText(readFileSync(p, 'utf8')), d))) out.push([relative(dist, p), x]); } };
  walk(dist);
  return out;
}
/** Problems outside WAITING, and places in WAITING that are right by now. */
export function verdict(found, waiting = WAITING, checked = () => true) {
  const wrong = new Set(found.map(([p]) => p));
  return [...found.filter(([p, x]) => !(waiting.includes(p) && /^"11[ -]/.test(x))).map(([p, x]) => `${p}: ${x}`), ...waiting.filter((p) => checked(p) && !wrong.has(p)).map((p) => `${p}: right by now, take it off the waiting list`)];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dist = process.argv[2];
  if (!dist || !existsSync(dist)) throw new Error('usage: node scripts/validate-counts.mjs dist');
  const bad = verdict([...siteProblems(dist), ...appProblems()]);
  if (bad.length) { console.error(`✗ numbers that are not the data's (${bad.length}):\n  ${bad.slice(0, 40).join('\n  ')}`); process.exit(1); }
  console.log(`✓ ${DATA.steps} steps, ${DATA.bonus} bonus steps, ${DATA.games} games in every page and app text${WAITING.length ? ` (waiting: ${WAITING.join(', ')})` : ''}`);
}
