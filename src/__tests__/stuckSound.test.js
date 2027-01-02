// A device whose sound output hangs: a clip loads and says "playing", but its time stays at 0 and neither "ended" nor "error"
// comes. Robot Chef, Treasure Map and Three Blue Cats then waited 5 to 6.5 seconds for every clip (16 for one order). Wanted:
// one short look, then the pace and the words of "sound off", sound tried again every round and at every tap to hear, and
// everything back with the first clip that moves. A slow line is not a hanging output. Real pages and code, no browser.
// Who Is It? and Word in the Wall came later with the same rules.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

vi.setConfig({ testTimeout: 30000 });
const G = join(process.cwd(), 'public', 'games');
const read = (...p) => readFileSync(join(G, ...p), 'utf8');
const FILES = { 'robot-chef': ['data.js', 'core.js', 'art.js', 'kids.js'], 'treasure-map': ['data.js', 'core.js', '../three-blue-cats/art.js', 'art.js'], 'three-blue-cats': ['data.js', 'core.js', 'art.js'],
  'who-is-it': ['core.js', 'art.js'], 'word-in-the-wall': ['data.js', 'core.js', 'pics.js', 'art.js'] };
let plays, mode, boxes;   // mode: 'ok' | 'slow' (4 s until the first sound) | 'stuck'

function load(game) {
  const html = read(game, 'index.html');
  document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/<script[\s\S]*?<\/script>/g, '');
  window.history.replaceState(null, '', `/games/${game}/`);
  localStorage.clear(); delete window.CDE_WAY; delete window.CDE_PLAYING;
  const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
  for (const f of ['../cde-l10n.js', '../next-game.js', '../end-card.js', 'l10n.js', ...FILES[game], 'game.js']) (0, eval)(read(game, f));
  state.mockRestore();
  document.dispatchEvent(new Event('DOMContentLoaded'));
}
const $ = (s) => document.querySelector(s);
const word = (w, k) => $(`#tray .t[data-w="${w}"]${k ? `[data-k="${k}"]` : ''}`).click();
const go = (ms) => vi.advanceTimersByTime(ms);
const until = (f, max = 60000) => { let t = 0; while (!f() && t < max) { go(50); t += 50; } expect(t, 'came at all').toBeLessThan(max); return t; };
const LEN = 700, LOAD = { ok: 40, slow: 4000, stuck: 40 };

beforeEach(() => {
  plays = []; mode = 'ok'; boxes = 0;
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  vi.stubGlobal('Audio', class {
    constructor() { boxes++; this.paused = true; this.readyState = 0; this.from = null; }
    set src(v) { this.url = v; this.readyState = 0; this.from = null; this.at = 0; clearTimeout(this.t); }
    get src() { return this.url; }
    get currentTime() { return this.from == null ? this.at || 0 : (Date.now() - this.from) / 1000; }
    play() {
      const m = mode; plays.push(this.url); this.paused = false; clearTimeout(this.t);
      this.t = setTimeout(() => {
        this.readyState = 4; this.onplaying?.();
        if (m === 'stuck') return;
        this.from = Date.now();
        this.t = setTimeout(() => { this.at = LEN / 1000; this.from = null; this.paused = true; this.onended?.(); }, LEN);
      }, LOAD[m]);
      return Promise.resolve();
    }
    pause() { this.at = this.currentTime; this.from = null; this.paused = true; clearTimeout(this.t); }
  });
  vi.stubGlobal('fetch', () => Promise.resolve({ blob: () => null }));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const LOOK = 2000;   // the most that one look at a hanging output may cost

describe('Robot Chef on a device whose sound hangs', () => {
  const RC = () => window.RC, wish = () => $('#wish').textContent;
  const taps = () => { for (let i = 0; i < 30 && !RC().busy; i++) expect(RC().dbg.solveForTest()).toBe(true); };
  const order = () => { const k = RC().roundKey; taps(); return until(() => RC().roundKey !== k); };
  const quiet = () => { load('robot-chef'); go(3000); $('#snd').click(); return order(); };

  it('stuck: the words come after one short look, and an order takes as long as with the sound off', () => {
    const off = quiet();
    mode = 'stuck'; load('robot-chef'); go(LOOK);
    expect(wish()).toBe('I want a banana, please.');
    expect(order()).toBeLessThanOrEqual(off + 50);
  });
  it('stuck in the middle of a request: at most one look is lost, once', () => {
    const off = quiet();
    load('robot-chef'); go(3000); mode = 'stuck';
    expect(order()).toBeLessThanOrEqual(off + LOOK);
  });
  it('slow line: it is waited for, the words stay hidden and every clip is asked for', () => {
    mode = 'slow'; load('robot-chef'); go(3900); expect(wish()).toBe('');
    go(2000); expect(wish()).toBe('');
    const n = plays.length; RC().dbg.solveForTest(); expect(plays.length).toBe(n + 1);
  });
  it('normal: nothing is written, every word is said', () => {
    load('robot-chef'); RC().go(2); go(3000); expect(wish()).toBe('');
    const n = plays.length; RC().dbg.solveForTest(); expect(plays.length).toBe(n + 1); go(3000); expect(wish()).toBe('');
    expect(boxes).toBe(1);
  });
  it('recovery: sound is tried with every new request, and the first clip that moves brings the hidden words back', () => {
    mode = 'stuck'; load('robot-chef'); go(LOOK);
    const n = plays.length; order(); expect(plays.length).toBe(n + 1);   // nothing during the order; the new request is tried
    go(LOOK); expect(wish()).not.toBe('');
    mode = 'ok'; order(); go(3000); expect(wish()).not.toBe('');   // it stands until this request is done
    order(); go(3000); expect(wish()).toBe('');
  });
  it('recovery: the speaker button and the sound button try again at once', () => {
    for (const tap of [() => $('#hear').click(), () => { $('#snd').click(); $('#snd').click(); }]) {
      mode = 'stuck'; load('robot-chef'); RC().go(2); go(LOOK); let n = plays.length; RC().dbg.solveForTest(); expect(plays.length).toBe(n);   // known to hang: not asked
      mode = 'ok'; tap(); go(2000); n = plays.length; $('#clear').click(); RC().dbg.solveForTest(); expect(plays.length).toBe(n + 1);
    }
  });
  it('free kitchen: every new order tries again', () => {
    mode = 'stuck'; load('robot-chef'); RC().go(0, true);
    word('cut'); word('egg'); go(9000); word('wash'); go(LOOK);
    const n = plays.length; word('egg'); go(9000); expect(plays.length).toBe(n);
    mode = 'ok'; word('cut'); expect(plays.length).toBe(n + 1); go(1000); word('egg'); expect(plays.length).toBe(n + 2);
  });
});

describe('Treasure Map on a device whose sound hangs', () => {
  const TM = () => window.TM, said = () => $('#say').textContent.trim();
  const at = (l, r) => { Object.assign(TM().S, { lvl: l, rd: r, free: false, seed: 3 }); TM().go(l); };
  const map = () => { const k = TM().roundKey; let t = 0; while (TM().roundKey === k && t < 90000) { TM().dbg.solveForTest(); go(50); t += 50; } return t; };
  const quiet = (l, r) => { load('treasure-map'); $('#snd').click(); at(l, r); go(LOOK); return map(); };

  it('stuck: the words come after one short look, and a map takes as long as with the sound off', () => {
    for (const [l, r] of [[0, 0], [3, 0]]) {
      const off = quiet(l, r); $('#snd').click();
      mode = 'stuck'; load('treasure-map'); at(l, r); go(LOOK);
      expect(said()).toBe(TM().R.parts.map(TM().C.say).join(' '));
      expect(map(), `level ${l + 1}`).toBeLessThanOrEqual(off + 50); mode = 'ok';
    }
  });
  it('stuck in the middle of a map: at most one look is lost, once', () => {
    const off = quiet(3, 0);
    load('treasure-map'); at(3, 0); go(9000); mode = 'stuck';
    expect(map()).toBeLessThanOrEqual(off + LOOK);
  });
  it('slow line: it is waited for, the words stay hidden and the next direction is asked for', () => {
    mode = 'slow'; load('treasure-map'); at(3, 0); expect(TM().R.parts.length).toBeGreaterThan(1);
    go(3900); expect(said()).toBe(''); go(2000); expect(said()).toBe(''); expect(plays.length).toBe(2);
  });
  it('normal: nothing is written, every direction is said', () => {
    load('treasure-map'); at(3, 0); go(9000); expect(said()).toBe(''); expect(plays.length).toBe(TM().R.parts.length); expect(boxes).toBe(1);
  });
  it('recovery: sound is tried on every new map and at a tap; after a clip that moved the next map is only spoken again', () => {
    mode = 'stuck'; load('treasure-map'); at(0, 0); go(LOOK);
    let n = plays.length; $('#hear').click(); expect(plays.length).toBe(n + 1); go(LOOK);
    n = plays.length; map(); expect(plays.length).toBe(n + 1);   // nothing during the map; the new one is tried
    go(LOOK); expect(said()).not.toBe('');
    mode = 'ok'; map(); go(4000); expect(said()).not.toBe('');
    map(); go(4000); expect(said()).toBe('');
  });
});

describe('Three Blue Cats on a device whose sound hangs', () => {
  const T = () => window.TBC, wish = () => $('#wish').textContent;
  const solve = () => { const k = T().roundKey; for (let i = 0; i < 8 && !T().busy; i++) expect(T().dbg.solveForTest()).toBe(true); return until(() => T().roundKey !== k); };
  const quiet = () => { load('three-blue-cats'); $('#snd').click(); return solve(); };

  it('stuck: the sentence comes after one short look, and a wish takes as long as with the sound off', () => {
    const off = quiet();
    mode = 'stuck'; load('three-blue-cats'); $('#hear').click(); go(LOOK);
    expect(wish()).toBe('I want a frog.');
    expect(solve()).toBeLessThanOrEqual(off + 50);
    expect(wish()).toBe(T().wish.en);   // the next wish has its sentence at once
  });
  it('stuck in the middle of a wish: at most one look is lost, once', () => {
    const off = quiet();
    load('three-blue-cats'); $('#hear').click(); go(3000); mode = 'stuck';
    expect(solve()).toBeLessThanOrEqual(off + LOOK);
  });
  it('slow line: her sentence is waited for as before (4 seconds), and the next word is asked for', () => {
    mode = 'slow'; load('three-blue-cats'); $('#hear').click(); go(3900); expect(wish()).toBe('');
    go(2000); const n = plays.length; word('hat'); expect(plays.length).toBe(n + 1);
  });
  it('normal: nothing is written, every word is said', () => {
    load('three-blue-cats'); $('#hear').click(); go(4000); expect(wish()).toBe('');
    const n = plays.length; word('frog'); expect(plays.length).toBe(n + 1); expect(boxes).toBe(1);
  });
  it('recovery: sound is tried with every new wish and at a tap; after a clip that moved the next wish is only spoken again', () => {
    mode = 'stuck'; load('three-blue-cats'); $('#hear').click(); go(LOOK);
    let n = plays.length; $('#hear').click(); expect(plays.length).toBe(n + 1); go(LOOK);
    n = plays.length; solve(); expect(plays.length).toBe(n + 1);   // nothing during the wish; the new one is tried
    go(LOOK); mode = 'ok'; solve(); go(4000); expect(wish()).not.toBe('');
    solve(); go(4000); expect(wish()).toBe('');
  });
  it('free play: every tapped word tries again', () => {
    mode = 'stuck'; load('three-blue-cats'); T().go(0, true); const t = document.querySelectorAll('#tray .t'); t[0].click(); go(LOOK);
    mode = 'ok'; const n = plays.length; t[1].click(); expect(plays.length).toBe(n + 1);
  });
});

describe('Who Is It? on a device whose sound hangs', () => {
  const WI = () => window.WI, words = () => $('#panel').textContent.includes(WI().R.lines[0]);
  const solve = () => { const id = WI().roundId; return until(() => { if (WI().phase !== 'talk') WI().dbg.stepForTest(); return WI().roundId !== id; }, 90000); };
  let seed = 1; const same = () => { seed = 7; WI().setRandom(() => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }); };   // the same children both times
  const quiet = (l) => { load('who-is-it'); $('#snd').click(); same(); WI().go(l); go(LOOK); return solve(); };

  it('stuck: a round takes as long as with the sound off, after one short look', () => {
    for (const l of [0, 3]) { const off = quiet(l); mode = 'stuck'; load('who-is-it'); same(); WI().go(l); go(LOOK); expect(solve(), `level ${l + 1}`).toBeLessThanOrEqual(off + 50); mode = 'ok'; }
  });
  it('stuck in the middle of a round: at most one look is lost, once', () => {
    const off = quiet(3); load('who-is-it'); same(); WI().go(3); go(LOOK); mode = 'stuck';
    expect(solve()).toBeLessThanOrEqual(off + LOOK);
  });
  it('stuck: a description shows its words after one short look', () => {
    mode = 'stuck'; load('who-is-it'); WI().go(6); go(350 + LOOK); expect(words()).toBe(true);
  });
  it('slow line: it is waited for, the words stay hidden and the next sentence is asked for', () => {
    mode = 'slow'; load('who-is-it'); WI().go(6); go(4200); expect(words()).toBe(false);
    go(1500); expect(words()).toBe(false); expect(plays.length).toBe(2);
  });
  it('normal: nothing is written, every sentence is said', () => {
    load('who-is-it'); WI().go(6); go(6000); expect(words()).toBe(false); expect(plays.length).toBe(WI().R.lines.length); expect(boxes).toBe(1);
  });
  it('recovery: sound is tried with every new round and at a tap; a clip that moved brings the hidden words back', () => {
    mode = 'stuck'; load('who-is-it'); WI().go(6); go(350 + LOOK);
    let n = plays.length; $('#hear').click(); expect(plays.length).toBe(n + 1); go(LOOK);
    n = plays.length; $('#panel .ln').click(); expect(plays.length).toBe(n + 1); go(LOOK);
    n = plays.length; solve(); go(500); expect(plays.length).toBe(n + 1);   // nothing more in the old round; the new one is tried
    mode = 'ok'; solve(); go(6000); expect(words()).toBe(false);
  });
  it('one lost clip in a question: the answer is still asked for and said', () => {
    load('who-is-it'); WI().go(0); go(3000); const { R, C } = WI(), q = C.all(R.L, R.rows, R.g)[0], n = plays.length;
    [['sub', q.sub], ['noun', q.noun]].forEach(([k, v]) => $(`#tray .t[data-k="${k}"][data-w="${v}"]`).click()); go(1000);
    mode = 'stuck'; $(`#tray .t[data-k="col"][data-w="${q.a}"]`).click(); go(100); mode = 'ok';
    until(() => /^(Yes, it is|No, it isn't)\.$/.test($('#say').textContent), 3000); expect(plays.length).toBeGreaterThan(n + 1);
  });
});

describe('Word in the Wall on a device whose sound hangs', () => {
  const W = () => window.WITW, see = () => !$('#see').hidden;
  const wall = () => { const k = W().roundKey; W().dbg.solveForTest(); return until(() => W().roundKey !== k); };
  // from a wall that was answered to the next one that the child can answer
  const heard = () => until(() => W().phase === 'roll');
  const start = (l) => { load('word-in-the-wall'); W().play(l); return heard(); };

  it('stuck: the picture stands there after one short look, and later walls need a third of it', () => {
    mode = 'stuck'; expect(start(2)).toBeLessThanOrEqual(LOOK); expect(see()).toBe(true);
    wall(); expect(heard()).toBeLessThanOrEqual(800); expect(see()).toBe(true);
  });
  it('stuck: a wrong letter still writes both words, and the game goes on at about the pace of sound off', () => {
    load('word-in-the-wall'); $('#snd').click(); W().play(2); go(LOOK);
    const miss = () => { const k = W().roundKey; W().dbg.missForTest(); let both = false; const t = until(() => { both = both || document.querySelectorAll('#board .said').length === 2; return W().roundKey !== k; }); expect(both).toBe(true); return t; };
    const off = miss();
    mode = 'stuck'; start(2); expect(miss()).toBeLessThanOrEqual(off + 600);
  });
  it('slow line: it is waited for and no picture comes', () => {
    mode = 'slow'; load('word-in-the-wall'); W().play(2); go(3900); expect(see()).toBe(false); expect(W().phase).toBe('wait');
    go(2000); expect(see()).toBe(false); expect(W().phase).toBe('roll');
  });
  it('normal: no picture, every wall says its word', () => {
    start(2); for (let i = 0; i < 4; i++) { expect(see()).toBe(false); const n = plays.length; wall(); heard(); expect(plays.length).toBe(n + 1); }
    expect(boxes).toBe(1);
  });
  it('recovery: every wall asks for its clip, however many were silent, and the first one that moves brings the voice back', () => {
    mode = 'stuck'; start(2);
    for (let i = 0; i < 5; i++) { const n = plays.length; wall(); heard(); expect(plays.length, `wall ${i + 2}`).toBeGreaterThan(n); expect(see()).toBe(true); go(700); }
    mode = 'ok'; wall(); heard(); go(1000); expect(see()).toBe(true);   // the help stands until this wall is done
    wall(); heard(); expect(see()).toBe(false);
  });
  it('recovery: the sound button tries again at once', () => {
    mode = 'stuck'; start(2); go(700); mode = 'ok'; $('#snd').click(); $('#snd').click(); go(1000); expect(see()).toBe(false);
  });
});
