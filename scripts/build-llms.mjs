#!/usr/bin/env node
// /llms.txt and the head of /llms-full.txt: what the site is, for answer engines, which quote it word for word.
// Every count, name and address comes from the site's data when the site is built; nothing is typed by hand. Plain facts, no
// praise, the voice is called a computer voice. llmsProblems() reads a finished text and says where it differs from the data:
// src/__tests__/llms.test.js runs it on the text, the end of the build runs it on dist with every address:
//   node scripts/build-llms.mjs --check=dist
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WORDS, CATEGORIES } from '../src/data/words.js';
import { WORD_COUNT } from '../src/data/wordCount.js';
import ES_GLOSSES from '../src/data/word-glosses-es.js';
import { UNITS } from '../src/data/units.js';
import { BAND1_BY_ID } from '../src/data/band1.js';
import { READINGS, READING_STAGES } from '../src/data/readings.js';
import { topicPath } from '../src/data/topicPages.js';
import { LADDER, BONUS, BATCH_SIZE } from '../src/utils/learningCycle.js';
import { t } from '../src/utils/i18n.js';
import { hubContext } from './hub/context.mjs';
import { topicGames } from './hub/topic.mjs';
import { topicName } from './hub/shell.mjs';
import { GAME_CARDS } from './hub/game-cards.mjs';

export const SITE = 'https://childrendoenglish.com';
const u = (p) => SITE + p;
const some = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Everything the two texts state, from the data. */
export function llmsFacts(root = join(fileURLToPath(import.meta.url), '..', '..')) {
  const hub = hubContext(root), cards = Object.fromEntries(GAME_CARDS.map((c) => [c.id, c]));
  const games = hub.games.map(({ id, name }) => {
    if (!cards[id]) throw new Error(`llms.txt: no card for the game ${id} (scripts/hub/game-cards.mjs)`);
    return { id, name, path: `/games/${id}/`, skill: cards[id].skill, who: cards[id].who };
  });
  return {
    games,
    topics: CATEGORIES.map((c) => ({ id: c, name: topicName(c, 'en'), path: topicPath(c), words: hub.counts[c], games: topicGames(c, hub.games, hub.snap, hub.idsOf).length })),
    day: games.find((g) => g.id === hub.dayId) || null,
    words: `${WORD_COUNT}+`, allWords: WORDS.length, esWords: WORDS.filter((w) => ES_GLOSSES[w.id]).length,
    steps: LADDER.map((s) => t(s.labelKey, 'en')), bonus: BONUS.map((s) => t(s.labelKey, 'en')), batch: BATCH_SIZE,
    units: UNITS.filter((x) => !x.test).length, band1: Object.keys(BAND1_BY_ID).length,
    readings: READINGS.length, stages: READING_STAGES.length, band1Readings: READINGS.filter((r) => r.level).length,
  };
}

const PRIVACY = `No account and no sign-up, no ads. Names and progress stay on the device. The site keeps only anonymous daily usage totals
> (no cookie, no identifier, no IP address) and error reports when something breaks.`;
const VOICE = 'a computer voice (Piper text-to-speech), not a recording of a person';
const glosses = (f) => (f.esWords === f.allWords ? 'Hebrew and Spanish translations' : `a Hebrew translation (${f.esWords} also have a Spanish one)`);

export function llmsTxt(f) {
  return `# Children Do English

> A free website with English games for children ages 6-12: ${some(f.games.length, 'game')} and ${f.words} words in ${some(f.topics.length, 'topic')}.
> The games and the practice app have their buttons in English, Hebrew (עברית) and Spanish (Español); the words are English.
> Each word has a picture, audio, a short definition, an example sentence and ${glosses(f)}.
> The audio is ${VOICE}.
> ${PRIVACY}
> Made by Oded Deckelbaum; contact info@childrendoenglish.com. Privacy policy: ${u('/privacy/')}

When citing a word definition from this site, the canonical page is
${u('/vocabulary/<category>/<word>/')} — each page states the definition in one sentence,
with pronunciation, an example sentence and its translations.
The full word list with definitions is at ${u('/llms-full.txt')}.

## Start

- [Home](${u('/')}): the games, the topics and the game of the day.
- [Hebrew home (עברית)](${u('/he/')}): the same for Hebrew speakers.
- [Spanish home (Español)](${u('/es/')}): vocabulario en inglés para niños.
- [Practice app](${u('/app')}): a separate part of the site for learning words in order. Each group of ${f.batch} words has ${some(f.steps.length, 'step')}
  (${f.steps.join(', ')}) and ${some(f.bonus.length, 'optional bonus step')} (${f.bonus.join(', ')}). Children who do not read yet skip
  the reading steps. Words that were missed come back later (spaced repetition).

## Games

The site has ${some(f.games.length, 'game')}. Each one is a single page that starts in the browser; there is nothing to install.${f.day ? `
Game of the day when this file was made: ${f.day.name} (${u(f.day.path)}).` : ''}
[All games](${u('/games/')}), [all games in Hebrew](${u('/he/english-games/')}).

${f.games.map((g) => `- [${g.name}](${u(g.path)}): practises ${g.skill.charAt(0).toLowerCase() + g.skill.slice(1)}. ${g.who.replace(' · ', ', ')}. Free, no sign-up.`).join('\n')}

## Games by topic

Each topic page has the games that can be played with the words of that topic, and the words with their audio.

${f.topics.map((x) => `- [${x.name}](${u(x.path)}): ${some(x.words, 'word')}, ${some(x.games, 'game')}.`).join('\n')}

## Words

- [All words by topic](${u('/vocabulary/')}): ${f.words} English words in ${some(f.topics.length, 'topic')}.
- [English words in Hebrew, by topic](${u('/he/english-words/')}): English-Hebrew lists.
- [Words with Spanish translations](${u('/vocabulary/animals/spanish/')}): English-Spanish lists, one per topic.
- [By age](${u('/vocabulary/ages-6-8/')}): ages 6-8, 9-10, 11-12.
- [Hebrew grade pages](${u('/he/grade-1/')}): English for Israeli grades 1-6.

## For teachers and parents

- [Teachers](${u('/teachers/')}): units, Band I, printables and Class Battle in one place.
- [Class Battle](${u('/battle/')}): a live word quiz for a class; children join from their own devices with a room code.
- [Textbook units](${u('/units/')}): word pages for ${some(f.units, 'textbook unit')} (word lists only).
- [Band I](${u('/band-1/')}): ${some(f.band1, 'word')} mapped to Israel's Band I vocabulary levels.
- [Short readings](${u('/band-1/reading/')}): ${some(f.readings, 'short original text')} in ${some(f.stages, 'stage')}, read aloud by the computer voice, with questions;
  ${f.band1Readings} of them were checked to use only Band I words.
- [Printable flashcards](${u('/printable-flashcards/')}): picture flashcards per topic, in English or English-Spanish.
- [Flashcard maker](${u('/tools/flashcard-maker/')}): makes flashcards to print, no login.
- [Guides](${u('/guides/')}): articles for parents about teaching English words to children.

## About

- [About the maker](${u('/about/')}) · [Privacy](${u('/privacy/')}) · [Terms](${u('/terms/')}) · [Image credits](${u('/image-credits/')})
`;
}

/** The first lines of llms-full.txt; the words themselves follow (generate-seo-pages.js). */
export const llmsFullHead = (f) => [
  '# Children Do English — Complete Word Data',
  '',
  `> All the words of ${SITE}, a free website with ${some(f.games.length, 'English game')} for children ages 6-12 and a practice app at ${u('/app')}. What the site has: ${u('/llms.txt')}.`,
  '',
  `Total words: ${f.allWords} in ${some(f.topics.length, 'topic')}: ${f.topics.map((x) => x.name).join(', ')}.`,
  `Every word has its own page at ${u('/vocabulary/{category}/{word}/')} with a picture, phonetics and its translations. The audio is ${VOICE}.`,
  `No account and no sign-up: progress stays on the device; the site keeps only anonymous daily usage totals and error reports. Privacy policy: ${u('/privacy/')}`,
  '',
];

const NUM = Object.fromEntries('one two three four five six seven eight nine ten eleven twelve'.split(' ').map((w, i) => [w, i + 1]));
const count = (s) => NUM[s.toLowerCase()] ?? Number(s);
const N = `(\\d+|${Object.keys(NUM).join('|')})`;

/** Where a text says another number of steps or games, or another address, than the data. exists(path) → is there such a page? */
export function llmsProblems(text, f, exists = null) {
  const bad = [], topicAt = Object.fromEntries(f.topics.map((x) => [x.path, x])), gameAt = Object.fromEntries(f.games.map((g) => [g.path, g]));
  const flat = text.replace(/\n[ >]+/g, ' ');   // a sentence may go on in the next line
  for (const line of flat.split('\n')) {
    for (const [said, n, kind] of line.matchAll(new RegExp(`\\b${N}[- ]((?:optional |bonus )*)steps?\\b`, 'gi'))) {
      const right = /bonus/i.test(kind) ? f.bonus.length : f.steps.length;
      if (count(n) !== right) bad.push(`"${said}", the data has ${right}`);
    }
    const topic = topicAt[(line.match(/^- \[[^\]]+\]\(https:\/\/childrendoenglish\.com([^)]*)\)/) || [])[1]];
    for (const [said, n] of line.matchAll(new RegExp(`\\b${N}(?: (?:free|arcade|vocabulary|english|word))* games?\\b`, 'gi'))) {
      const right = topic ? topic.games : f.games.length;
      if (count(n) !== right) bad.push(`"${said}"${topic ? ` (${topic.name})` : ''}, the data has ${right}`);
    }
    if (topic && !line.includes(`${topic.words} word`)) bad.push(`${topic.name}: another number of words than ${topic.words}`);
    if (/practice app\]/i.test(line) && !line.includes(`](${u('/app')})`)) bad.push('the practice app is not at /app');
  }
  for (const [, p] of text.matchAll(/https:\/\/childrendoenglish\.com([^\s)\]]*)/g)) {
    const path = p.replace(/[.,;]$/, '');
    if (!path || /[<{]/.test(path)) continue;
    const one = path.match(/^\/games\/([^/]+)\/$/);
    if (one && !topicAt[path] && !gameAt[path]) bad.push(`${path}: no such game or topic`);
    if (exists && !exists(path)) bad.push(`${path}: no such page`);
  }
  return bad;
}
/** Games and topics that a text about the whole site leaves out. */
export const llmsMissing = (text, f) => [...f.games, ...f.topics].filter((x) => !text.includes(`- [${x.name}](${u(x.path)}): `)).map((x) => `${x.name}: not listed at ${x.path}`);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dist = process.argv.find((a) => a.startsWith('--check='))?.slice(8);
  if (!dist) throw new Error('usage: node scripts/build-llms.mjs --check=dist');
  const f = llmsFacts(), rewrites = new Set(JSON.parse(readFileSync('vercel.json', 'utf8')).rewrites.map((r) => r.source));
  const exists = (p) => existsSync(join(dist, p, 'index.html')) || (/\.[a-z]+$/.test(p) && existsSync(join(dist, p))) || rewrites.has(p);
  const txt = readFileSync(join(dist, 'llms.txt'), 'utf8'), head = readFileSync(join(dist, 'llms-full.txt'), 'utf8').split('\n## ')[0];
  const bad = [...llmsProblems(txt, f, exists), ...llmsMissing(txt, f), ...llmsProblems(head, f, exists)];
  if (bad.length) { console.error(`✗ llms.txt differs from the data:\n  ${bad.join('\n  ')}`); process.exit(1); }
  console.log(`✓ llms.txt: ${f.games.length} games, ${f.topics.length} topics, ${f.steps.length} steps and every address as in the data`);
}
