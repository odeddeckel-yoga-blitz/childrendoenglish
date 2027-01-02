// Missing Letter (second review 01-02). Keeping c and k apart gave every c word the buttons c g s and every k word k g s, and the
// s words kept c k s: the three buttons alone named the answer (c g s was always c, k g s always k, c k s always s), in every
// c / k / s round of level 2, with and without a topic. A child who saw that never had to look at the word or listen.
// Now g and s words share those button sets, and an s or g word gets only one of c / k beside it.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import { GAME_TOPICS } from '../data/gameTopics.js';
import { openGame, closeGame } from './helpers/gamePage.js';

vi.setConfig({ testTimeout: 60000 });
beforeEach(() => { vi.useFakeTimers(); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); });

// the rounds of the c / k / s / g kind: the best a child can do who knows only which three buttons are shown
function bySet(rounds) {
  const sets = {};
  for (const r of rounds) { const k = [...r.options].sort().join(''); (sets[k] = sets[k] || {})[r.answer] = (sets[k][r.answer] || 0) + 1; }
  let best = 0, n = 0;
  for (const k in sets) { const v = Object.values(sets[k]); best += Math.max(...v); n += v.reduce((a, b) => a + b, 0); }
  return { sets, rule: n ? best / n : 0, n };
}
const hard = (r) => /^[ckgs]$/.test(r.answer) && r.options.some((l) => l !== r.answer && /[ckgs]/.test(l));
const deals = (li, n) => Array.from({ length: n }, () => window.ML.dbg.plan(li)).flat().filter(hard);

describe('Missing Letter: the three buttons alone do not name the answer', () => {
  it('level 2 without a topic', () => {
    openGame('missing-letter');
    const rs = deals(1, 600), t = bySet(rs);
    expect(rs.length).toBeGreaterThan(1200);                       // the c / k rounds still come, about 2.7 a level
    expect(rs.filter((r) => r.options.includes('c') && r.options.includes('k'))).toEqual([]);
    for (const k in t.sets) expect(Object.keys(t.sets[k]).length, `buttons ${k}: always ${Object.keys(t.sets[k])}`).toBeGreaterThanOrEqual(3);
    expect(t.rule).toBeLessThan(0.8);
  });
  it('level 3 without a topic: k g s is not always k', () => {
    openGame('missing-letter');
    const t = bySet(deals(2, 600));
    for (const k in t.sets) expect(Object.keys(t.sets[k]).length, `buttons ${k}: always ${Object.keys(t.sets[k])}`).toBeGreaterThanOrEqual(2);
  });
  it.each(GAME_TOPICS['missing-letter'].map((t) => [t]))('%s, level 2', (topic) => {
    openGame('missing-letter', `?topic=${topic}`);
    const rs = deals(1, 600), t = bySet(rs);
    expect(rs.length).toBeGreaterThan(600);
    expect(rs.filter((r) => r.options.includes('c') && r.options.includes('k'))).toEqual([]);
    for (const k in t.sets) expect(Object.keys(t.sets[k]).length, `buttons ${k}: always ${Object.keys(t.sets[k])}`).toBeGreaterThanOrEqual(2);
    expect(t.rule).toBeLessThan(0.8);
  });
  it('the added g and s words: no wrong letter spells a word of this game, and every one has a photo and a clip', () => {
    openGame('missing-letter');
    const ML = window.ML, own = new Set(ML.LEVELS.flatMap((l) => l.items.map((it) => it[0]))), bad = [];
    for (const lv of ML.LEVELS) for (const it of lv.items) {
      const [w, i] = it;
      for (const f of [`images/${w}.webp`, `audio/${w}.mp3`]) if (!fs.existsSync(`public/${f}`)) bad.push(`${w}: no ${f}`);
      for (const d of 'ckgs') { const t = w.slice(0, i) + d + w.slice(i + 1); if (/[ckgs]/.test(w[i]) && d !== w[i] && (own.has(t) || ML.BLOCK[t])) bad.push(`${w}: ${d} makes ${t}`); }
    }
    expect(bad).toEqual([]);
  });
  it('with a topic: the k of knife is never the gap (it is not heard; it was asked with c and s, then with s and g)', () => {
    openGame('missing-letter', '?topic=everyday');
    const silent = (window.ML_ITEMS || []).filter((it) => it[0][it[1]] === 'k' && it[0][it[1] + 1] === 'n').map((it) => `${it[0]}@${it[1]}`);
    expect(window.ML_ITEMS.length).toBeGreaterThan(300);
    expect(silent).toEqual([]);
  });
  it('every round still has three buttons and one right letter, every topic and level', () => {
    for (const q of ['', ...GAME_TOPICS['missing-letter'].map((t) => `?topic=${t}`)]) {
      openGame('missing-letter', q);
      for (const li of [0, 1, 2]) for (let k = 0; k < 150; k++) {
        const p = window.ML.dbg.plan(li);
        expect(p.length, `${q} level ${li + 1}`).toBe(8);
        for (const r of p) {
          expect(new Set(r.options).size, `${r.word} ${r.options}`).toBe(r.options.length);
          expect(r.options.length, `${r.word} ${r.options}`).toBeGreaterThanOrEqual(3);
          expect(r.options.filter((l) => l === r.answer).length).toBe(1);
        }
      }
      closeGame();
    }
  });
});
