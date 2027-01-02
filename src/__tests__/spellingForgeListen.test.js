// Spelling Forge levels 7-8 (review 01-02). Level 7 jumped to words of 6 to 8 letters, a quarter of them level-3 words (glacier,
// scarlet, unicycle), with no photo AND no meaning: three hard things at once. Now one step: level 7 = six letters, level 8 = six
// or seven, words of levels 1-2 only, and the Hebrew / Spanish meaning stays (it gives no letter). Reached the way a child
// reaches it: the last word of level 6 forged.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openGame, closeGame, tick } from './helpers/gamePage.js';

vi.setConfig({ testTimeout: 90000 });
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] }); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); });

// the last word of level n-1, forged through the pad: the next word is level n's first
async function reach(n) {
  const S = window.SF.state;
  S.level = n - 1; S.wordIdx = 2;
  window.SF.dbg.solveForTest(); window.SF.forge();
  for (let t = 0; t < 8000 && !(S.level === n && S.wordIdx === 0 && !S.locked); t += 100) await tick(100);
  expect(S.level).toBe(n);
  return S.word;
}

describe('Spelling Forge: the listen-only levels climb one step at a time', () => {
  it.each([[7, 6, 6], [8, 6, 7]])('level %i: words of %i to %i letters, word levels 1-2 only', async (lv, a, b) => {
    const g = openGame('spelling-forge'); g.start(); await tick(500);
    const seen = new Set(), bad = new Set();
    for (let k = 0; k < 40; k++) {
      window.SF.state.usedIds = new Set();
      const w = await reach(lv); seen.add(w.en);
      const level = window.CDE_TOPICS.get(w.id).lv;
      if (w.en.length < a || w.en.length > b || level > 2) bad.add(`${w.en} (${w.en.length} letters, level ${level})`);
    }
    expect([...bad]).toEqual([]);
    expect(seen.size).toBeGreaterThan(15);   // still many words
  });
  it('the Hebrew meaning stays in a listen-only round; the photo stays hidden', async () => {
    const g = openGame('spelling-forge', '?lang=he'); g.start(); await tick(500);
    const w = await reach(7);
    expect(document.getElementById('photoCard').classList.contains('myst')).toBe(true);
    const he = document.getElementById('heWord');
    expect(he.textContent).toBe(window.CDE_TOPICS.get(w.id).he);
    expect(he.style.display).not.toBe('none');
  });
  // second review 01-02: "the meaning gives no letter" is not so in Spanish, where it is often the word itself (banana, violín,
  // tomate, guitarra): 18 of the 78 level-7 words. Such a meaning is hidden until the word is forged; the others stay.
  it('Spanish: a meaning written like the word is hidden in a listen-only round, the others stay', async () => {
    const g = openGame('spelling-forge', '?lang=es'); g.start(); await tick(500);
    const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const he = document.getElementById('heWord'), told = new Set(); let alike = 0, other = 0;
    for (let k = 0; k < 150 && !(alike >= 3 && other >= 3); k++) {
      window.SF.state.usedIds = new Set();
      const w = await reach(7), es = window.CDE_TOPICS.get(w.id).es;
      expect(he.textContent).toBe(es);
      if (plain(es).slice(0, 3) === w.en.slice(0, 3)) { alike++; if (he.style.display !== 'none') told.add(`${w.en}: ${es}`); }
      else { other++; expect(he.style.display, `${w.en}: ${es}`).not.toBe('none'); }
    }
    expect(alike).toBeGreaterThanOrEqual(3);
    expect([...told]).toEqual([]);
    window.SF.dbg.solveForTest(); window.SF.forge(); await tick(200);
    expect(he.style.display).not.toBe('none');   // the word is forged: photo and meaning show
  });
  it('a learner\'s own ?words= set keeps its long and hard words on level 7', async () => {
    const set = ['glacier', 'airplane', 'scarlet', 'unicycle', 'mechanic'];
    const g = openGame('spelling-forge', '?words=' + set.join(',')); g.start(); await tick(500);
    const seen = new Set();
    for (let k = 0; k < 30; k++) { window.SF.state.usedIds = new Set(); seen.add((await reach(7)).id); }
    expect([...seen].sort()).toEqual([...set].sort());
  });
});
