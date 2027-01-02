// Rhyme Time (review 01-02). Only the target word was said: a beginner had to know the English names of three pictures (vet,
// dad, park) or tap three speakers every round. And a wrong picture could be one a child names with a word of the rhyming
// family: a cap beside hat when the target is bat, a jeep beside car for jar (the site's clash table, word-bank.js).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import vm from 'vm';
import { openGame, closeGame, tick } from './helpers/gamePage.js';

vi.setConfig({ testTimeout: 60000 });
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] }); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); });

// the site's clash table, as the picture games read it
function siteClash() {
  const window = {}, ctx = vm.createContext({ window, document: {}, location: { search: '' } });
  for (const f of ['word-bank.js', 'topic-words.js']) vm.runInContext(fs.readFileSync(`public/games/${f}`, 'utf8'), ctx);
  return window.CDE_TOPICS.clash;
}
const word = (src) => src.replace(/\.mp3.*$/, '');

describe('Rhyme Time: the three choices are said at the start of a round', () => {
  it('target, then each choice in screen order with its picture lit', async () => {
    const g = openGame('rhyme-time'); g.start();
    const r = window.RT.dbg.round, lit = [];
    for (let t = 0; t < 8000; t += 50) { await tick(50); const l = window.RT.dbg.lit; if (l && lit.at(-1) !== l) lit.push(l); }
    const order = [...document.querySelectorAll('#app .opt')].map((b) => b.dataset.word);
    expect(g.said.map(word)).toEqual([r.target, ...order]);
    expect(lit).toEqual(order);                          // every choice lit once, left to right: no choice stands out
    expect(window.RT.dbg.lit).toBe(null);                // nothing stays lit
    expect(document.querySelectorAll('#app .hear .lab:not([hidden])').length).toBe(3);
  });
  it('a tap on a speaker stops the reading', async () => {
    const g = openGame('rhyme-time'); g.start();
    for (let t = 0; t < 4000 && !window.RT.dbg.lit; t += 50) await tick(50);
    const first = window.RT.dbg.lit, order = [...document.querySelectorAll('#app .opt')].map((b) => b.dataset.word);
    expect(first).toBe(order[0]);
    document.querySelectorAll('#app .hear')[2].click();
    await tick(6000);
    expect(g.said.map(word).slice(-1)[0]).toBe(order[2]);
    expect(g.said.map(word).filter((w) => w === order[1])).toHaveLength(order[1] === order[2] ? 1 : 0);
    expect(window.RT.dbg.lit).toBe(null);
  });
  it('an answer in the middle of the reading stops it', async () => {
    const g = openGame('rhyme-time'); g.start();
    for (let t = 0; t < 4000 && !window.RT.dbg.lit; t += 50) await tick(50);
    const n = g.said.length;
    window.RT.dbg.solveForTest();
    await tick(300);
    const r = window.RT.state.rounds[0];
    expect(g.said.slice(n).map(word)).toEqual([r.target]);   // the answer pair starts; the reading does not go on
    expect(window.RT.dbg.lit).toBe(null);
  });
});

describe('Rhyme Time: no wrong picture that fits a word of the rhyming family', () => {
  it('every clash-table pair of this game\'s words is in its LOOK list', () => {
    openGame('rhyme-time');
    const clash = siteClash(), RIME = window.RT.RIME, ws = Object.keys(RIME), LOOK = (window.RT.LOOK || []).map((p) => p.join('-')), missing = [];
    for (const a of ws) for (const b of ws) if (a < b && RIME[a] !== RIME[b] && clash(a, b) && !LOOK.includes(`${a}-${b}`) && !LOOK.includes(`${b}-${a}`)) missing.push(`${a}-${b}`);
    expect(missing).toEqual([]);
  });
  it.each([[0], [1], [2]])('level %i: no dealt distractor clashes with the family', (lvl) => {
    openGame('rhyme-time');
    const clash = siteClash(), FAM = window.RT.FAM, bad = new Set();
    for (const r of window.RT.dbg.dealForTest(lvl, 3000)) for (const d of r.options) if (d !== r.answer && FAM[r.fam][1].some((w) => clash(d, w))) bad.add(`${r.target}: ${d}`);
    expect([...bad]).toEqual([]);
    for (let k = 0; k < 200; k++) expect(window.RT.dbg.dealForTest(lvl, 8).length).toBe(8);
  });
});
