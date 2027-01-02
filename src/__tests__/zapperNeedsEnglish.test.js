// Word Zapper needs English (01-02). In Hebrew and Spanish the meaning stood under the English word the moment it was called, so a
// child read it and tapped the picture without any English. Now the child works from the English word (seen and heard) first: the line
// under it says what to do, the meaning comes after about 2.5 s without a right tap (and the word is said again), or at once after a miss.
// The simulation plays the real game on a fake clock with pretend children who tap at the same pace:
//  - one who knows no English: the meaning on the screen (a line in the child's language that is not an instruction) tells the picture;
//    without it, any picture;
//  - one who knows the words: always the right picture.
// Before: the first one was right on nearly every first tap and climbed the levels like the second. Now: not above chance.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openGame, closeGame, tick } from './helpers/gamePage.js';

let q;
const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
vi.setConfig({ testTimeout: 300000 });   // minutes of play on a fake clock: seconds on a free machine, minutes on a busy one
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] }); sessionStorage.clear(); localStorage.clear(); q = 4242; vi.spyOn(Math, 'random').mockImplementation(rnd); });
afterEach(() => { closeGame(); vi.restoreAllMocks(); vi.useRealTimers(); });

const line = () => document.getElementById('targetHe');
const T = (k) => window.CDE_STRINGS[window.CDE_LANG || 'en'][k];
// what a child who reads only their own language gets from the line: the meaning, i.e. a shown line that is none of the game's own texts
const meaningOnScreen = () => {
  const e = line(), t = e.textContent.trim();
  if (e.style.opacity === '0' || !t) return false;
  return !Object.values(window.CDE_STRINGS[window.CDE_LANG || 'en']).some((v) => String(v).replace(/<[^>]+>/g, '').trim() === t);
};
const clips = (said) => said.filter((s) => !s.startsWith('pairs/')).length;

// `sec` seconds of play, one tap every `every` ms. knows: the child knows the words. waits: without the meaning, no tap (else a guess).
async function child({ lang, knows, waits = false, every = 1500, sec = 120, seed }) {
  q = seed;
  openGame('word-zapper', `?lang=${lang}`).start(); await tick(400);
  const W = window.WZ.dbg;
  let words = 0, firstRight = 0, taps = 0, lastWord = null, tried = false, zapped = 0, levelAt = [0];
  for (let t = 0; t < sec * 1000 && W.playing; t += every) {
    await tick(every);
    const word = W.targetWord(); if (!word) continue;
    const s = W.spritesForTest(); if (!s.length || !s.some((x) => x.right)) continue;
    const see = knows || meaningOnScreen();
    if (!see && waits) continue;
    const p = see ? s.find((x) => x.right) : s[Math.floor(rnd() * s.length)];
    const tier = W.tier, before = W.score;
    if (word !== lastWord) { lastWord = word; tried = false; words++; }
    W.tapForTest(p.x, p.y); taps++;
    if (W.score > before) { zapped++; if (!tried) firstRight++; lastWord = null; }
    tried = true;
    if (W.tier > tier) levelAt.push(t / 1000);
  }
  const r = { words, firstRight: words ? firstRight / words : 0, zapped, taps, tier: W.tier, alive: W.playing, levelAt };
  closeGame();
  return r;
}
const runs = async (o, n = 2) => { const all = []; for (let k = 0; k < n; k++) all.push(await child({ ...o, seed: 7000 + 97 * k })); return all; };
const mean = (a, f) => a.reduce((s, x) => s + f(x), 0) / a.length;

describe('the line under the English word', () => {
  it.each(['he', 'es'])('%s: says what to do at first; the meaning comes after 2.5 s with the word said again, or at once after a miss', async (lang) => {
    const g = openGame('word-zapper', `?lang=${lang}&words=cup,key,hat,bed`); g.start(); await tick(600);
    const W = window.WZ.dbg;
    expect(W.targetWord()).toBeTruthy();
    expect(line().textContent).toBe(T('careful'));
    expect(meaningOnScreen()).toBe(false); expect(W.meaningShown()).toBe(false);
    expect(line().classList.contains('ask')).toBe(true);   // the page keeps this line on one line (index.html)
    const n = clips(g.said);
    await tick(1800); expect(meaningOnScreen()).toBe(false);            // 2.4 s after the call: still the English word only
    await tick(300); expect(W.meaningShown()).toBe(true);                // 2.7 s: the meaning, and the word once more
    expect(meaningOnScreen()).toBe(true);
    expect(line().classList.contains('ask')).toBe(false);
    expect(clips(g.said)).toBe(n + 1);
    // the next word: a right tap before 2.5 s never brings the meaning
    W.solveForTest(); await tick(300);
    expect(line().textContent).toBe(T('careful'));
    const w2 = W.targetWord(); W.solveForTest(); await tick(2000);
    expect(W.targetWord()).not.toBe(w2); expect(W.meaningShown()).toBe(false);
    // a miss: the meaning at once
    W.wrongForTest(); expect(W.meaningShown()).toBe(true);
  });
  it('a known word gets no meaning by time, only after a miss', async () => {
    openGame('word-zapper', '?lang=he&words=cup,key,hat,bed');
    window.CDE_WORDMEM = { owner: () => null, entries: () => ['cup', 'key', 'hat', 'bed'].flatMap((w) => [w, w, w]).map((w) => ({ w, ok: 1, t: 1 })) };
    window.WZ.start(); await tick(600);
    const W = window.WZ.dbg; expect(W.knows(W.targetWord())).toBe(3);
    await tick(4000); expect(W.meaningShown()).toBe(false); expect(line().textContent).toBe(T('careful'));
    W.wrongForTest(); expect(W.meaningShown()).toBe(true);
  });
  it('English: the line says what to do and never shows Hebrew or Spanish; with the sound off it does not ask to listen', async () => {
    openGame('word-zapper').start(); await tick(600);
    expect(line().textContent).toBe('Listen first, then tap');
    await tick(3000); expect(line().textContent).toBe('Listen first, then tap');
    window.WZ.dbg.wrongForTest(); expect(line().textContent).toBe('Listen first, then tap');
    window.WZ.toggleMute(); expect(line().textContent.trim()).toBe('');
    window.WZ.toggleMute(); expect(line().textContent).toBe('Listen first, then tap');
  });
  it('with the sound off the meaning still comes after 2.5 s (a child who cannot listen is not left alone)', async () => {
    openGame('word-zapper', '?lang=he&words=cup,key,hat,bed').start(); window.WZ.toggleMute(); await tick(600);
    const W = window.WZ.dbg; W.solveForTest(); await tick(300);
    expect(line().textContent.trim()).toBe(''); expect(W.meaningShown()).toBe(false);
    await tick(2400); expect(W.meaningShown()).toBe(true);
  });
  it('a paused game holds the meaning back too (game time)', async () => {
    openGame('word-zapper', '?lang=es&words=cup,key,hat,bed').start(); await tick(600);
    window.CDE_WAY.pause(); await tick(5000); expect(window.WZ.dbg.meaningShown()).toBe(false);
    window.CDE_WAY.resume(); await tick(2700); expect(window.WZ.dbg.meaningShown()).toBe(true);
  });
});

describe('simulation: a child who knows no English, and one who knows the words', () => {
  for (const lang of ['he', 'es']) {
    it(`${lang}: the first is not above chance on the first tap any more; the second plays as before`, async () => {
      const none = await runs({ lang, knows: false });
      const all = await runs({ lang, knows: true });
      const rate = mean(none, (r) => r.firstRight), chance = 0.5;   // 2 pictures on level 1, more later: 1/2 is the most a guess gets
      // before the change the first child was right on nearly every first tap and climbed like the second (numbers in the commit)
      expect(rate, `no English: right on ${(rate * 100).toFixed(0)}% of first taps, level ${mean(none, (r) => r.tier).toFixed(1)}`).toBeLessThan(chance + 0.08);
      expect(mean(none, (r) => r.tier)).toBeLessThan(mean(all, (r) => r.tier) / 2);
      expect(mean(all, (r) => r.firstRight)).toBe(1);
      expect(Math.min(...all.map((r) => r.tier))).toBeGreaterThanOrEqual(8);
      expect(all.every((r) => r.alive)).toBe(true);
    });
  }
  it('a beginner who waits for the meaning is not stranded: every word comes, 2.5 s later, said twice', async () => {
    const wait = await runs({ lang: 'he', knows: false, waits: true }, 2);
    for (const r of wait) { expect(r.alive).toBe(true); expect(r.zapped).toBeGreaterThan(20); }
  });
});
