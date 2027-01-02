// The games that share public/games/word-audio.js on a device whose sound output hangs: a clip loads and says "playing", but its
// time stays at 0 and neither "ended" nor "error" comes. Each word then cost its full limit (1.8 to 3.5 seconds), and in Sound Pairs
// and Read It, which had no limit, the second word of "hear both" never came. Wanted: one short look, later words nearly none, the
// sound asked for every time, normal play back with the first clip that moves; a slow line is waited for as before; and where a word
// is only heard, it is written (or its picture shown) and the child is not marked wrong. Real pages and code, no browser.
// The three games with their own player: stuckSound.test.js.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openGame, closeGame } from './helpers/gamePage.js';

vi.setConfig({ testTimeout: 30000 });
const LEN = 600, LOAD = { ok: 40, slow: 2500, stuck: 40 };
let mode, plays;   // mode: 'ok' | 'slow' (2.5 s until the first sound) | 'stuck'

class FakeAudio {
  constructor(src) { this.src = src; this.paused = true; this.readyState = 0; this.error = null; this.ended = false; this.from = null; this.at = 0; }
  addEventListener() {} removeEventListener() {}
  get currentTime() { return this.from == null ? this.at : (Date.now() - this.from) / 1000; }
  set currentTime(v) { this.at = v; if (this.from != null) this.from = Date.now() - v * 1000; }
  play() {
    const m = mode; plays.push(this); this.name = this.src.split('/').pop().split('.')[0]; this.paused = false; this.ended = false; clearTimeout(this.t);
    this.t = setTimeout(() => {
      this.readyState = 4; if (m === 'stuck') return;
      this.from = Date.now();
      this.t = setTimeout(() => { this.at = LEN / 1000; this.from = null; this.paused = true; this.ended = true; this.onended?.(); }, LEN);
    }, this.readyState ? 5 : LOAD[m]);
    return Promise.resolve();
  }
  pause() { this.at = this.currentTime; this.from = null; this.paused = true; clearTimeout(this.t); }
}
const go = (ms) => vi.advanceTimersByTime(ms);
const $ = (s) => document.querySelector(s);
const open = (id, search = '') => { const g = openGame(id, search); g.start(); return g; };

beforeEach(() => { vi.useFakeTimers(); plays = []; mode = 'ok'; vi.stubGlobal('Audio', FakeAudio); vi.stubGlobal('fetch', () => new Promise(() => {})); });
afterEach(() => { closeGame(); vi.useRealTimers(); vi.unstubAllGlobals(); });

// ---------- the shared file itself ----------
describe('waiting for a word (cdeSay, cdeSayDone)', () => {
  const wait = (word, cap = 3000) => { window.cdeSay(word); let t = 0, done = false; window.cdeSayDone(cap, () => { done = true; }); while (!done && t < 60000) { go(20); t += 20; } return t; };
  beforeEach(() => { openGame('opposites'); });

  it('stuck: the first word costs one look, every later one nearly nothing, and each one is asked for', () => {
    mode = 'stuck';
    expect(wait('hot')).toBeLessThanOrEqual(1800);
    for (const w of ['cold', 'big', 'small', 'big']) expect(wait(w), w).toBeLessThanOrEqual(600);
    expect(plays.map((c) => c.name)).toEqual(['hot', 'cold', 'big', 'small', 'big']);
  });
  it('recovery: the next clip that moves is heard to its end, and the one after it too', () => {
    mode = 'stuck'; wait('hot'); wait('cold');
    mode = 'ok'; for (const w of ['big', 'small']) { wait(w); expect(plays.at(-1).ended, w).toBe(true); }
    mode = 'stuck'; expect(wait('hot'), 'a full look again').toBeGreaterThan(1400);
  });
  it('slow line: a clip that is still loading is not a hanging output, before and after one hung', () => {
    mode = 'slow'; expect(wait('hot', 5000)).toBeGreaterThanOrEqual(2500 + LEN); expect(plays[0].ended).toBe(true);
    mode = 'stuck'; wait('cold');
    mode = 'slow'; wait('big', 5000); expect(plays.at(-1).ended).toBe(true);
  });
  it('a word that hangs does not wake up over what comes next', () => {
    mode = 'stuck'; wait('hot'); expect(plays[0].paused).toBe(true);
  });
  it('a word loaded ahead that hung once is looked at anew', () => {
    window.cdePreload(['hot']); mode = 'stuck'; wait('hot'); mode = 'ok'; wait('hot'); expect(plays[1]).toBe(plays[0]); expect(plays[1].ended).toBe(true);
  });
  it('a clip that was paused is not a hanging clip', () => {
    window.cdeSay('hot'); go(300); let done = false; window.cdeSayDone(3000, () => { done = true; });
    plays[0].pause(); go(20000); mode = 'stuck'; const t = wait('cold'); expect(done).toBe(true); expect(t, 'a full look: nothing hung so far').toBeGreaterThan(1400);
  });
});

// ---------- every game that waits ----------
// [game, test hook, is the round answered?, which round?]
const over = (S) => S.answered;
const GAMES = [
  ['simon-says', 'SS', over], ['feelings', 'FE', over], ['true-or-false', 'TF', over], ['sentence-builder', 'SB', over], ['shopping-list', 'SL', over],
  ['letter-drop', 'LD', over], ['picture-bingo', 'PB', (S) => S.busy, (S) => S.callNo], ['beginning-sounds', 'BS', over], ['missing-letter', 'ML', (S) => S.done],
  ['odd-one-out', 'OO', over], ['opposites', 'OPP', over], ['rhyme-time', 'RT', over], ['spelling-forge', 'SF', (S) => S.locked, (S) => S.wordIdx],
];
// how long the game goes on by itself after a right answer, for a few rounds; the child thinks for 0.8 seconds
function pace(id, hook, answered, round = (S) => S.round) {
  const g = open(id), G = window[g && hook], S = G.S || G.state || G.dbg.S, out = [];
  const until = (f, what) => { let t = 0; while (!f() && t < 60000) { go(50); t += 50; } expect(t, `${id}: ${what}`).toBeLessThan(60000); return t; };
  for (let i = 0; i < (/forge|bingo/.test(id) ? 2 : 4); i++) {   // Spelling Forge has 3 words a level, and 3 marks can be a bingo
    go(800);
    const n = round(S);
    until(() => { if (!answered(S)) { G.dbg.solveForTest(); if (id === 'spelling-forge') G.forge(); } return answered(S); }, 'an answer');
    out.push(until(() => round(S) !== n && !answered(S), 'the next round'));
  }
  closeGame(); return out;
}
describe('the next round after a right answer, on a device whose sound hangs', () => {
  it.each(GAMES)('%s: one look at most for the first word, then the usual pace', (id, hook, answered, round) => {
    const usual = Math.max(...pace(id, hook, answered, round));
    mode = 'stuck'; const stuck = pace(id, hook, answered, round);
    expect(Math.max(...stuck)).toBeLessThanOrEqual(usual + 1700);
    expect(stuck.filter((t) => t > usual + 100).length, `rounds that wait: ${stuck.join(' ')}, usual ${usual}`).toBeLessThanOrEqual(1);
  });
  it('word-memory: a board takes one look longer than usual, not one per word', () => {
    const board = () => { open('word-memory', '?topic=animals'); const W = window.WM; let t = 0; while (W.S.phase === 'play' && t < 90000) { W.dbg.solveForTest(); go(50); t += 50; } closeGame(); return t; };
    vi.spyOn(Math, 'random').mockReturnValue(0.4);
    const usual = board(); mode = 'stuck'; const stuck = board(); vi.restoreAllMocks();
    expect(stuck).toBeLessThanOrEqual(usual + 1700);
  });
});

// ---------- "hear both" ----------
const target = () => plays.at(-1).name;
const other = (sel = '#app .opt') => [...document.querySelectorAll(sel)].find((b) => b.dataset.word !== target());
describe('Sound Pairs', () => {
  const play = () => { open('sound-pairs'); go(500); };
  const round = () => { $('#teachGo').click(); go(300); };

  // since 01-02 the game opens with a pair to meet (one of five, both words said in turn), a miss says both words again by
  // itself, and the next round comes without a tap
  it('stuck: the second word of "hear both" is asked for, at the start and after a wrong tap', () => {
    mode = 'stuck'; play(); const met = [...document.querySelectorAll('#app .teach .opt')].map((c) => c.dataset.word); go(2600); expect(plays.map((c) => c.name)).toEqual(met);
    go(1000); expect(document.querySelectorAll('.pulse')).toHaveLength(0);
    round(); const w = target(), b = other(); b.click(); const n = plays.length; go(3000);
    expect(plays.slice(n, n + 2).map((c) => c.name)).toEqual([w, b.dataset.word]);
  });
  it('stuck: the word stands there, a right tap by reading works, and what was read is not counted as heard', () => {
    mode = 'stuck'; play(); go(2600); round();
    expect($('#written').textContent).toBe(target());
    const sent = []; vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { sendBeacon: (_u, b) => sent.push(b) }));
    other().click(); expect($('.feedback').textContent).toBe(`${$('.opt.ok').dataset.word} — not ${$('.opt.no').dataset.word}`);
    expect(sent.join()).not.toContain('"mp"');
  });
  it('stuck and tapped wrong before the game knew: the round does not count as wrong', () => {
    mode = 'stuck'; play(); round();   // on to the round after half a second
    other().click(); expect($('.opt.no')).not.toBeNull();
    go(2600); expect($('.opt.no')).toBeNull(); expect($('.opt.ok').dataset.word).toBe(plays[1].name);
    // the rest of the level by reading: all ten rounds count as right, the one tapped wrong too
    for (let r = 0; r < 400 && !$('.score'); r++) { if ($('#teachGo')) $('#teachGo').click(); else if ($('#written') && !$('.opt.ok')) document.querySelector(`#app .opt[data-word="${$('#written').textContent}"]`).click(); go(100); }
    expect($('.score').textContent).toContain('10 / 10');
  });
  it('normal and slow line: nothing is written, a wrong tap is wrong, and both words are heard to the end', () => {
    for (const m of ['ok', 'slow']) {
      mode = m; plays = []; play(); go(8000); round(); go(4000); expect($('#written')).toBeNull();
      other().click(); go(400); expect($('.opt.no')).not.toBeNull();
      for (let t = 0; t < 15000 && $('.opt.no'); t += 50) go(50);   // both words again, then on by itself: nothing is cut short for it
      expect($('.opt.no')).toBeNull(); expect(plays.every((c) => c.ended)).toBe(true); expect(plays.length).toBe(5); closeGame(); vi.clearAllTimers();   // the game left behind would go on to its next pair
    }
  });
  it('recovery: the round after a clip that moved is only spoken again', () => {
    mode = 'stuck'; play(); go(2600); round(); mode = 'ok'; $('#sayBtn').click(); go(1000);
    document.querySelector(`#app .opt[data-word="${target()}"]`).click(); go(1500); expect($('#written')).toBeNull();
  });
});

describe('Read It', () => {
  const toHear = () => { open('read-it'); go(100); for (let i = 0; i < 4; i++) { document.querySelector(`#app .opt[data-word="${$('#readWord').textContent}"]`).click(); go(1200); } expect($('#readWord')).toBeNull(); };
  it('stuck: after a wrong tap both words are asked for; the word stands there and is not called "heard"', () => {
    mode = 'stuck'; toHear(); go(2000); expect($('#written').textContent).toBe(target());
    const w = target(), b = other(), n = plays.length; b.click(); expect($('.feedback').textContent).toContain('It says');
    go(2000); expect(plays.slice(n).map((c) => c.name)).toEqual([w, b.dataset.word]);
  });
  it('stuck and tapped wrong before the game knew: it does not count as wrong', () => {
    mode = 'stuck'; toHear(); go(400); other().click(); expect($('.opt.no')).not.toBeNull(); go(2600); expect($('.opt.no')).toBeNull();
  });
  it('normal and slow line: nothing is written and both words are heard', () => {
    for (const m of ['ok', 'slow']) { toHear(); mode = m; go(4000); other().click(); go(8000); expect($('#written')).toBeNull(); expect($('.opt.no')).not.toBeNull(); expect(plays.at(-1).ended).toBe(true); closeGame(); mode = 'ok'; }
  });
});

// ---------- games where a word is only heard ----------
describe('a word that is only heard and cannot be heard', () => {
  it('Picture Bingo: it stands on the loudspeaker button, and a miss before that does not count', () => {
    mode = 'stuck'; open('picture-bingo'); go(900); const P = window.PB.dbg, name = () => $('#sayBtn span').textContent;
    expect(P.wrongForTest()).toBe(true); expect(P.S.misses).toBe(1); expect(name()).toBe('Hear it again');
    go(2000); expect(name()).toBe(window.CDE_TOPICS.get(P.call).en); expect(P.S.misses).toBe(0); expect(P.S.totalMisses).toBe(0);
    P.solveForTest(); go(1200); expect(name()).toBe(window.CDE_TOPICS.get(P.call).en);   // the next call has its word at once
    mode = 'ok'; $('#sayBtn').click(); go(1000); P.solveForTest(); go(3000); expect(name()).toBe('Hear it again');
  });
  it('Shopping List: the list is written above the basket', () => {
    const line = () => $('.hud-label').textContent;
    open('shopping-list'); go(9000); expect(line()).toBe('Listen, then pick 2 things in order.'); closeGame();
    mode = 'stuck'; open('shopping-list'); const L = window.SL; go(2200); expect(line()).toBe(L.dbg.round.list.join(', '));
    go(1500); expect(L.dbg.solveForTest(), 'the shelf is open').toBe(true);
  });
  it('Spelling Forge, listen-only levels: the photo comes back', () => {
    const hidden = () => $('#photoCard').classList.contains('myst');
    const last = () => { open('spelling-forge'); const G = window.SF; (G.S || G.state).level = 7; go(500); G.dbg.solveForTest(); G.forge(); go(4000); };
    last(); go(3000); expect(hidden()).toBe(true); closeGame();
    mode = 'stuck'; last(); go(500); expect(hidden()).toBe(false);
  });
  it('Letter Twins, letter sounds: the picture says the word; the word itself stays hidden, and a miss before that does not count', () => {
    const pic = () => !$('.pic').hidden;
    open('letter-twins', '?track=sounds'); go(5000); expect(pic()).toBe(false); closeGame();
    mode = 'stuck'; open('letter-twins', '?track=sounds'); go(2200); expect(pic()).toBe(true); expect($('.gap-word').classList.contains('hidden-word')).toBe(true); closeGame();
    open('letter-twins', '?track=sounds'); go(400); const w = target(); [...document.querySelectorAll('#app [data-letter]')].find((b) => b.dataset.letter !== w[0]).click();
    expect($('.opt.no')).not.toBeNull(); go(2200); expect($('.opt.no')).toBeNull();
  });
});
