// Picture Bingo (review 01-02): a child who does not know the called word was told "Listen again!" for ever, with no word
// on the card and the right square never shown; card 2 was 20% level-3 words (trampoline, badminton); after five cards the
// end card still said "All three cards done!"; the x-ray photo (the bones of a hand) came into picture rounds; park and
// path (both photos of a path under trees) could stand on one card.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openGame, closeGame, tick } from './helpers/gamePage.js';

vi.setConfig({ testTimeout: 60000 });
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] }); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); });

const D = () => window.PB.dbg;
const squareOf = (w) => [...document.querySelectorAll('#grid .sq')].find((b, i) => D().card[i] === w && !D().marked[i]);
async function waitCall() { for (let i = 0; i < 40 && (D().busy || !D().call); i++) await tick(200); expect(D().call).toBeTruthy(); }

describe('Picture Bingo: two misses on one call show the answer', () => {
  it('first miss: nothing shown; second miss: the right square pulses and the word stands on the loudspeaker button', async () => {
    const g = openGame('picture-bingo'); g.start(); await waitCall();
    const w = D().call, en = window.CDE_TOPICS.get(w).en;
    D().wrongForTest(); await tick(50);
    expect(document.querySelectorAll('#grid .sq.hint')).toHaveLength(0);
    expect(document.querySelector('#sayBtn span').textContent).not.toBe(en);
    D().wrongForTest(); await tick(50);
    const hinted = document.querySelectorAll('#grid .sq.hint');
    expect(hinted).toHaveLength(1);
    expect(hinted[0]).toBe(squareOf(w));
    expect(document.querySelector('#sayBtn span').textContent).toBe(en);
    expect(D().S.misses).toBe(2);   // the help costs what the misses cost
    D().solveForTest(); await tick(50);
    expect(document.querySelectorAll('#grid .sq.hint')).toHaveLength(0);
    await waitCall();
    expect(document.querySelector('#sayBtn span').textContent).not.toBe(en);   // the next call starts clean
  });
  it('a "not on my card" call: after two misses that button pulses', async () => {
    const g = openGame('picture-bingo'); g.start(); await waitCall();
    D().startLevel(2);
    for (let k = 0; k < 6 && !D().decoy; k++) { await waitCall(); if (!D().decoy) { D().solveForTest(); await tick(50); } }
    await waitCall(); expect(D().decoy).toBe(true);
    D().wrongForTest(); D().wrongForTest(); await tick(50);
    expect(document.getElementById('notOn').classList.contains('hint')).toBe(true);
  });
});

describe('Picture Bingo: cards 2 and 3 start with easy words', () => {
  it.each([[''], ['animals'], ['food'], ['everyday']])('%s: no level-3 word on cards 2 and 3 while the topic has enough easier ones', (t) => {
    openGame('picture-bingo', t ? `?topic=${t}` : '');
    let n = 0, hard = 0;
    for (let k = 0; k < 150; k++) for (const lv of [1, 2]) for (const w of D().deal(lv).card) { n++; if (window.CDE_TOPICS.get(w).lv === 3) hard++; }
    expect(hard / n).toBeLessThanOrEqual(0.05);
  });
});

describe('Picture Bingo: the end card after more than three cards', () => {
  it('says "Card done!", not "All three cards done!"', async () => {
    const g = openGame('picture-bingo'); g.start(); await waitCall();
    D().startLevel(4);
    for (let i = 0; i < 80 && !document.getElementById('pbStop'); i++) { if (!D().busy && D().call) D().solveForTest(); await tick(400); }
    document.getElementById('pbStop').click();
    const h = document.querySelector('.card h2').textContent;
    expect(h).not.toMatch(/three/i);
    expect(h).toMatch(/Card done!/);
  });
});

describe('Picture Bingo and the other picture games: pictures a child should not meet side by side or at all', () => {
  it('the x-ray photo (bones of a hand) is in no picture round; the word stays in the word list', () => {
    openGame('picture-bingo');
    const T = window.CDE_TOPICS;
    expect(T.get('x-ray')).toBeTruthy();
    for (const topic of ['', 'everyday']) expect(T.pictures(topic).map((w) => w.id)).not.toContain('x-ray');
    expect(Object.values(window.PB.TOPICS).flat()).not.toContain('x-ray');
  });
  it('park and path never stand on one card', () => {
    openGame('picture-bingo');
    expect(window.CDE_TOPICS.clash('park', 'path')).toBe(true);
    for (let k = 0; k < 300; k++) { const c = D().deal(2).card; expect(c.includes('park') && c.includes('path')).toBe(false); }
  });
});
