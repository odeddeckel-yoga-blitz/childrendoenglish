// Word Memory (review 01-02): the first board (3 pairs) was drawn from every word of the topic, so a beginner's first three words
// were often quail, hedgehog or ostrich (94% of default first boards held a word above level 1). Now the first board of a run
// takes level-1 words when the topic has enough; the boards after it take every word, as before.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GAME_TOPICS } from '../data/gameTopics.js';
import { openGame, closeGame } from './helpers/gamePage.js';

vi.setConfig({ testTimeout: 60000 });
beforeEach(() => { vi.useFakeTimers(); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); });

const ids = () => [...new Set(window.WM.dbg.state.deck.map((c) => c.id))];
const lv1 = (id) => window.CDE_TOPICS.get(id).lv === 1;

describe('Word Memory: the first board of a run is easy words', () => {
  it.each([['animals'], ['mixed'], ...GAME_TOPICS['word-memory'].filter((t) => t !== 'animals').map((t) => [t])])('%s', (t) => {
    const g = openGame('word-memory', `?topic=${t}`); g.start();
    const T = window.CDE_TOPICS, easy = (t === 'mixed' ? T.pictures('') : T.pictures(t)).map((w) => w.id).filter(lv1);
    const enough = T.later(easy, 3, {}).length >= 3;
    let hard = 0;
    for (let k = 0; k < 150; k++) { window.WM.dbg.restartForTest(0); hard += ids().filter((id) => !lv1(id)).length; }
    if (enough) expect(hard).toBe(0); else expect(easy.length, `${t}: too few level-1 pictures, the board takes every word`).toBeLessThan(6);
  });
  it('the boards after the first still bring harder words (animals)', () => {
    const g = openGame('word-memory', '?topic=animals'); g.start();
    let hard = 0;
    // board 2 of a run: startLevel without a reset, through the level card's own button
    for (let k = 0; k < 40; k++) {
      window.WM.dbg.restartForTest(0);
      let guard = 0; while (window.WM.S.phase === 'play' && guard++ < 50) { window.WM.dbg.solveForTest(); vi.advanceTimersByTime(1500); }
      const nx = document.querySelector('#app .card .primary, #nextBtn, #app button.primary');
      if (nx) { nx.click(); vi.advanceTimersByTime(100); hard += ids().filter((id) => !lv1(id)).length; }
    }
    expect(hard).toBeGreaterThan(0);
  });
});
