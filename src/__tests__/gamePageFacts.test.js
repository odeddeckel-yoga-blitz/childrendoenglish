// What a game's page says about the game, against the game's own data. Word Memory went from six topics to 13 and its page went
// on saying six; Picture Bingo denied the bingo cards we print; Sound Pairs named six of its seven levels.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { GAME_TOPICS } from '../data/gameTopics.js';
import { GAME_CARDS } from '../../scripts/hub/game-cards.mjs';

const G = 'public/games';
const read = (id, f = 'index.html') => readFileSync(`${G}/${id}/${f}`, 'utf8');
const IDS = readdirSync(G, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const flat = (s) => s.replace(/\s+/g, ' ').trim();
const page = (id) => {
  const d = new JSDOM(read(id)).window.document;
  const ld = [...d.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => { const o = JSON.parse(s.textContent); return o['@graph'] || [o]; });
  const metas = [...d.querySelectorAll('meta[content]')].map((m) => m.content);
  d.querySelectorAll('script,style').forEach((s) => s.remove());
  return { d, ld, body: flat(d.body.textContent), all: [flat(d.body.textContent), d.title, ...metas, JSON.stringify(ld), GAME_CARDS.find((c) => c.id === id)?.desc || ''].join('\n') };
};
const NUM = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen'.split(' ');
const value = (s) => (NUM.includes(s.toLowerCase()) ? NUM.indexOf(s.toLowerCase()) + 1 : Number(s));
const counts = (text, noun) => [...text.matchAll(new RegExp(`(?<!first |next |last |Level |\\w-)\\b(\\d+|${NUM.join('|')}) ${noun}\\b`, 'gi'))].map((m) => value(m[1]));

/** Levels in the game's own code. Read It! and Sound Pairs list them, the two arcades and Word Zapper have their own shape. */
const LEVELS = { 'category-conveyor': () => Number(read('category-conveyor', 'game.js').match(/MAX_LV = (\d+)/)[1]), 'spelling-forge': () => 8, 'letter-twins': () => 4,
  'read-it': () => read('read-it', 'game.js').match(/ {2}\{id:'[a-z_]+', read:/g).length,
  'sound-pairs': () => read('sound-pairs', 'game.js').match(/ {2}\{id:'[a-z-]+', label:.*pairs:\[\[/g).length,
  'letter-trail': () => read('letter-trail', 'data.js').match(/ {4}\{ id: 'lv\d+', letters: /g).length,
  'three-blue-cats': () => 8, 'who-is-it': () => read('who-is-it', 'core.js').match(/ {4}\{ id: '\w+', n: /g).length,
  'word-in-the-wall': () => read('word-in-the-wall', 'data.js').match(/ {4}\{ id: '\w+',.* slots:/g).length,
  'robot-chef': () => (read('robot-chef', 'data.js').match(/rounds: ?\[/g) || []).length, 'treasure-map': () => (read('treasure-map', 'data.js').match(/rounds: ?\[/g) || []).length };

describe('the facts on the game pages', () => {
  it('every number of levels is the game\'s', () => {
    let seen = 0;
    for (const id of IDS) for (const n of counts(page(id).all, 'levels')) { seen++; expect(n, `${id}: ${n} levels`).toBe((LEVELS[id] || (() => 3))()); }
    expect(seen).toBeGreaterThan(20);
  });
  it('every number of topics is the number of topic buttons', () => {
    expect(counts(page('word-memory').all, 'topics').length).toBeGreaterThan(3);
    for (const id of ['word-memory', 'word-zapper', 'spelling-forge', 'category-conveyor']) for (const n of counts(page(id).all, 'topics')) expect(n, `${id}: ${n} topics`).toBe(GAME_TOPICS[id].length);
    expect(page('picture-bingo').body).toMatch(/Words come from twelve topics/); expect(GAME_TOPICS['picture-bingo']).toHaveLength(12);
  });
  it('Word Zapper: four sentences on what it practices, its topics, for whom, and how a run ends, as the game plays', () => {
    const { d } = page('word-zapper'), text = flat(d.querySelector('#menu > section.about p').textContent), code = read('word-zapper', 'game.js');
    expect(text.match(/[.!?](?= |$)/g)).toHaveLength(4);
    expect(text).toMatch(/practices listening/); expect(counts(text, 'topics')).toEqual([13]);
    expect(text).toContain(`ages ${GAME_CARDS.find((c) => c.id === 'word-zapper').who.match(/\d+-\d+/)[0].replace('-', ' to ')}`);
    expect(text).toContain('all three shields'); expect(code).toMatch(/shields:3, tier:1/);
    expect(text).toContain('from level 2, after three wrong taps'); expect(code).toContain('if(S.tier>=2&&S.wrongTaps>=3){ loseShield(); return; }');
    expect(d.querySelector('#startBtn').compareDocumentPosition(d.querySelector('section.about')) & 4).toBe(4);
  });
  it('Category Conveyor names every bin it can show', () => {
    const { body } = page('category-conveyor'), bins = [...read('category-conveyor', 'game.js').matchAll(/^ {2}\w+: *\{ name:'(\w+)'/gm)].map((m) => m[1]);
    expect(bins).toHaveLength(12);
    const answer = body.slice(body.indexOf('Which categories are in the game?'));
    for (const b of bins) expect(answer.slice(0, 330), b).toContain(b);
  });
  it('Picture Bingo leads to the bingo cards we print', () => {
    const { d, all } = page('picture-bingo');
    expect(all).not.toMatch(/no printable bingo|only on.screen|on-screen game/i);
    expect(d.querySelector('.about a[href="/printable-flashcards/"]')).not.toBeNull();
    const sheets = readFileSync('scripts/build-unit-pages.mjs', 'utf8'), pages = readFileSync('scripts/generate-seo-pages.js', 'utf8');
    expect(sheets).toMatch(/\[10, 20, 30, 40\]\.map\(\(n\) => `<option/); expect(sheets).toContain('data-sheet="bingo"');
    expect(pages.slice(pages.indexOf('function buildPrintableFlashcardsPage'), pages.indexOf('function buildPrintableFlashcardsPage') + 12000)).toContain("sheetsSection('en')");
  });
  it('the questions on the page and the ones search engines read are the same', () => {
    for (const id of IDS) {
      const { body, ld } = page(id), faq = ld.find((o) => o['@type'] === 'FAQPage');
      for (const q of faq?.mainEntity || []) { expect(body, id).toContain(flat(q.name)); expect(body, `${id}: ${q.name}`).toContain(flat(q.acceptedAnswer.text)); }
    }
  });
});
