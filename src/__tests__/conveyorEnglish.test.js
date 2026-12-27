// Category Conveyor needs English (owner 12-25). Pretend children play the real page for four minutes: one knows the words, one knows
// none but sees every open picture and reads the drawings on the bins, one taps anything. Two more know half of the words: one taps any bin
// when it is not sure, the other asks to hear the box again and waits. Before the closed boxes the second child
// played exactly as well as the first, and nobody could lose.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openGame, closeGame } from './helpers/gamePage.js';

vi.setConfig({ testTimeout: 900000 });
const seeded = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance', 'Date'] });
  vi.stubGlobal('requestAnimationFrame', (f) => setTimeout(() => f(performance.now()), 50));   // 20 pictures a second are enough
  vi.stubGlobal('cancelAnimationFrame', (i) => clearTimeout(i));
  localStorage.clear(); sessionStorage.clear();
});
afterEach(() => { closeGame(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const ZONE = [140, 288];   // the glowing zone (and its hidden grace) on a 390 px phone
const inZone = (S) => S.items.filter((i) => i.x >= ZONE[0] && i.x <= ZONE[1]).sort((a, b) => b.x - a.x)[0];
const lit = (bins) => bins.find((c) => document.getElementById(`bin-${c}`)?.classList.contains('hint'));

async function play(child, seed, secs = 240) {
  vi.spyOn(Math, 'random').mockImplementation(seeded(seed));
  const g = openGame('category-conveyor'); g.start();
  const { CC } = window, S = CC.dbg.state, rnd = seeded(seed + 999), tried = {};
  let item = null, ready = 0, t = 0; const half = (w) => [...w.en].reduce((a, c) => a + c.charCodeAt(0), 0) % 2 === 0;
  for (; t < secs * 1000 && S.playing; t += 50) {
    vi.advanceTimersByTime(50);
    const it = inZone(S);
    if (it !== item) { item = it; ready = t + 1100; }   // the word is spoken (0.6 s), then half a second to think
    if (!it || t < ready) continue;
    const bins = CC.dbg.bins(), known = child === 'english' || (child === 'pictures' && !it.closed) || (/^half/.test(child) && (!it.closed || half(it.w))), left = bins.filter((c) => !(tried[it.id] || []).includes(c));
    if (child === 'half, listens' && !known) { CC.dbg.hear(it); ready = t + 1e6; continue; }   // hears it again and lets it ride
    const pick = known ? it.w.cat : lit(bins) || left[Math.floor(rnd() * left.length)] || bins[0];
    if (pick !== it.w.cat) (tried[it.id] = tried[it.id] || []).push(pick);
    CC.tapBin(pick); ready = t + 1500; item = inZone(S); if (item !== it) ready = t + 1100;
  }
  const r = { level: S.level, sorted: S.sorted, score: S.score, shields: S.shields, over: !S.playing };
  closeGame(); return r;
}
async function many(child, n = 2) { const rs = []; for (let i = 0; i < n; i++) rs.push(await play(child, 100 + i)); const m = (k) => rs.reduce((a, r) => a + Number(r[k]), 0) / n; return { level: m('level'), sorted: m('sorted'), score: m('score'), over: m('over'), shields: m('shields') }; }

// The game before the boxes, the same children, seeds and four minutes (measured 12-25): english level 8 / 99 words, pictures 8 / 99, anything 4.5 / 31.
describe('four minutes of Category Conveyor', () => {
  it('who knows the words does as well as before; who only sees the pictures does clearly worse, and so does who taps anything', async () => {
    const english = await many('english'), pictures = await many('pictures'), anything = await many('anything');
    expect(english.level).toBe(8); expect(english.sorted).toBeGreaterThanOrEqual(99); expect(english.over).toBe(0); expect(english.shields).toBe(3);
    for (const [who, r] of Object.entries({ pictures, anything })) {
      expect(r.level, who).toBeLessThanOrEqual(5); expect(r.sorted, who).toBeLessThan(english.sorted / 2); expect(r.score, who).toBeLessThan(english.score / 5);
    }
    expect(anything.level).toBeLessThan(5);
  });
  it('knowing half of the words: tapping any bin when not sure is no better than listening again', async () => {
    const guesses = await many('half, guesses', 8), listens = await many('half, listens', 8);
    expect(listens.over, 'the careful child loses the game').toBe(0); expect(listens.shields).toBe(3);
    expect(listens.level).toBeGreaterThanOrEqual(guesses.level); expect(listens.score).toBeGreaterThanOrEqual(guesses.score);
  });
});
