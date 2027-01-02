// Missing Letter (review 01-02). Level 1 says "listen for each sound", but with a topic it asked for vowels nobody hears as
// their letter: z_bra, m_nkey (sounds like u), cam_l, lem_n, p_tato, gh_st. Level 2 offered c and k together for cat or kite:
// both sound /k/ and the picture cannot decide, so a beginner could only guess.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GAME_TOPICS } from '../data/gameTopics.js';
import { openGame, closeGame } from './helpers/gamePage.js';

beforeEach(() => { vi.useFakeTimers(); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); });

// first-syllable vowels that are long, a schwa or another letter's sound (judged by ear, review 01-02 + checker)
const NOT_HEARD = ['zebra', 'monkey', 'llama', 'banana', 'pizza', 'potato', 'pasta', 'tomato', 'honey', 'grapes', 'donut', 'table', 'sofa',
  'radio', 'robot', 'ghost', 'knight', 'comb'];
const gap = (r) => r.word.slice(0, r.gap) + '_' + r.word.slice(r.gap + 1);

describe('Missing Letter with a topic: level 1 asks only for a vowel a child can hear', () => {
  it.each(['animals', 'food', 'home', 'everyday', 'toys'].map((t) => [t]))('%s', (t) => {
    openGame('missing-letter', `?topic=${t}`);
    const bad = new Set();
    for (let k = 0; k < 60; k++) for (const r of window.ML.dbg.plan(0)) {
      if (/[aeiouy]/.test(r.word.slice(0, r.gap))) bad.add(`${gap(r)}: not the first syllable`);
      if (NOT_HEARD.includes(r.word)) bad.add(`${gap(r)}: not heard as ${r.answer}`);
    }
    expect([...bad]).toEqual([]);
  });
  it('a topic keeps the game only with eight such words on level 1 (so a level is never short)', () => {
    openGame('missing-letter');
    for (const t of GAME_TOPICS['missing-letter']) expect(new Set(window.CDE_TOPICS.gaps(t)[0].map((it) => it[0])).size, t).toBeGreaterThanOrEqual(8);
  });
});

describe('Missing Letter: a c or k sound never gets the other of c / k', () => {
  const ck = (plans) => { const bad = new Set(); for (const p of plans) for (const r of p) if (/[ck]/.test(r.answer) && r.options.includes('c') && r.options.includes('k')) bad.add(gap(r) + ' ' + r.options.join('')); return [...bad]; };
  it('level 2 without a topic', () => {
    openGame('missing-letter');
    expect(ck(Array.from({ length: 300 }, () => window.ML.dbg.plan(1)))).toEqual([]);
    const kWords = Array.from({ length: 300 }, () => window.ML.dbg.plan(1)).flat().filter((r) => /[ck]/.test(r.answer));
    expect(kWords.length).toBeGreaterThan(300);   // the c / k words still come, with g and s beside them
    expect(kWords.every((r) => r.options.length === 3)).toBe(true);
  });
  it.each(GAME_TOPICS['missing-letter'].map((t) => [t]))('%s: every level', (t) => {
    openGame('missing-letter', `?topic=${t}`);
    expect(ck(Array.from({ length: 100 }, () => [0, 1, 2].flatMap((li) => window.ML.dbg.plan(li))))).toEqual([]);
  });
});

describe('Missing Letter: an o that sounds like u never has u beside it', () => {
  it('monkey and honey, every level and topic', () => {
    for (const q of ['', '?topic=animals', '?topic=food']) {
      openGame('missing-letter', q);
      for (const it of [['monkey', 1, 'V'], ['honey', 1, 'V', 'aeiu']]) expect(window.ML.dbg.decoys(it), `${it[0]} ${q}`).not.toContain('u');
    }
  });
});
