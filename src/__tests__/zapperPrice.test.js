// Word Zapper (12-25): tapping everything was free (a wrong tap cost nothing, so a child who taps at random never lost), and the
// Hebrew / Spanish meaning stood under every word for ever, so the game could be played without English. Beginners keep level 1 as it was.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openGame, closeGame, tick } from './helpers/gamePage.js';

let q;
const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
vi.setConfig({ testTimeout: 90000 });   // minutes of play on a fake clock: slow on a busy machine
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] }); sessionStorage.clear(); localStorage.clear(); q = 12345; vi.spyOn(Math, 'random').mockImplementation(rnd); });
afterEach(() => { closeGame(); vi.restoreAllMocks(); vi.useRealTimers(); });

// play `sec` seconds: a tap every `every` ms on a picture; knows = chance that the child knows the word (else any picture)
async function play(knows, every, sec) {
  let taps = 0;
  for (let t = 0; t < sec * 1000 && window.WZ.dbg.playing; t += every) {
    await tick(every);
    const s = window.WZ.dbg.spritesForTest(); if (!s.length) continue;
    const p = (rnd() < knows && s.find((x) => x.right)) || s[Math.floor(rnd() * s.length)];
    window.WZ.dbg.tapForTest(p.x, p.y); taps++;
  }
  return { alive: window.WZ.dbg.playing, tier: window.WZ.dbg.tier, taps };
}
const to = async (tier) => { while (window.WZ.dbg.tier < tier) { window.WZ.dbg.solveForTest(); await tick(300); } };

describe('a wrong tap matters a little', () => {
  it('tapping at random comes to an end; a child who knows most words plays on', async () => {
    let ended = 0;
    for (let k = 0; k < 3; k++) { q = 1000 + k; openGame('word-zapper').start(); await tick(500); if (!(await play(0, 800, 150)).alive) ended++; }
    let alive = 0, tier = 0;
    for (let k = 0; k < 3; k++) { q = 2000 + k; openGame('word-zapper').start(); await tick(500); const r = await play(0.85, 2200, 100); if (r.alive) alive++; tier += r.tier; }
    expect(ended).toBe(3); expect(alive).toBe(3); expect(tier / 3).toBeGreaterThan(4);
  }, 120000);
  it('level 1: no price at all; level 2: the third wrong tap on one word costs one shield, the picture never drops to the ground by it', async () => {
    openGame('word-zapper').start(); await tick(1500);
    const y = window.WZ.dbg.spriteY(); for (let i = 0; i < 6; i++) window.WZ.dbg.wrongForTest();
    expect(window.WZ.dbg.shields).toBe(3); expect(window.WZ.dbg.spriteY()).toBe(y);
    await to(2); await tick(300);
    const y2 = window.WZ.dbg.spriteY(); window.WZ.dbg.wrongForTest(); window.WZ.dbg.wrongForTest();
    expect(window.WZ.dbg.shields).toBe(3); expect(window.WZ.dbg.spriteY()).toBeGreaterThan(y2);
    window.WZ.dbg.wrongForTest(); expect(window.WZ.dbg.shields).toBe(2); expect(window.WZ.dbg.hasTargetSprite()).toBe(true);
  });
});

// 01-02: the meaning no longer stands under a new word at once (a child read it and tapped without any English): it comes late
// under every word that is not known yet (zapperNeedsEnglish.test.js has the whole rule).
describe('the meaning comes late, and not at all under a known word', () => {
  const seen = () => window.WZ.dbg.meaningShown();
  const untilTarget = async (id) => { for (let i = 0; i < 80 && window.WZ.dbg.targetWord() !== id; i++) { window.WZ.dbg.solveForTest(); await tick(400); } expect(window.WZ.dbg.targetWord()).toBe(id); };
  it.each(['he', 'es'])('%s: late at first and after two right answers, away after three, back after a miss', async (lang) => {
    openGame('word-zapper', `?lang=${lang}&words=cup,key,hat,bed`).start(); await tick(600);
    const met = {};
    for (let i = 0; i < 40; i++) {
      const id = window.WZ.dbg.targetWord(), n = met[id] || 0; expect(window.WZ.dbg.knows(id)).toBe(Math.min(3, n));
      expect(seen(), `${id} ${n}`).toBe(false);
      if (n === 0 || n === 2) { await tick(2600); expect(seen(), `${id} ${n}, 2.6 s later`).toBe(true); }
      window.WZ.dbg.solveForTest(); met[id] = n + 1; await tick(400);
      if (!window.WZ.dbg.playing) window.WZ.start();
    }
    await untilTarget('hat'); await tick(2600); expect(seen()).toBe(false);
    window.WZ.dbg.wrongForTest(); expect(seen()).toBe(true); expect(window.WZ.dbg.knows('hat')).toBe(0);
  });
  it('what the site already knows about the words counts: three right answers in other games', async () => {
    openGame('word-zapper', '?lang=he&words=cup,key,hat,bed');
    window.CDE_WORDMEM = { owner: () => null, entries: () => ['cup', 'cup', 'cup', 'key'].map((w) => ({ w, ok: 1, t: 1 })) };
    window.WZ.start(); expect(window.WZ.dbg.knows('cup')).toBe(3); expect(window.WZ.dbg.knows('key')).toBe(1);
  });
});
