// 12-22: Word Zapper downloaded all 82 photos (3.2 MB) 2.5 s after the page opened, without a tap. It now loads the easy
// level on START, harder levels when they are reached, and never drops a card whose photo is not there.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const SRC = fs.readFileSync(path.join(ROOT, 'public/games/word-zapper/game.js'), 'utf8');
const HTML = fs.readFileSync(path.join(ROOT, 'public/games/word-zapper/index.html'), 'utf8');
const LV = Object.fromEntries([...SRC.matchAll(/\{id:'(\w+)',[^}]*?lv:(\d)/g)].map((m) => [m[1], Number(m[2])]));

let asked, open, frame, now, listeners;
const RealImage = window.Image;
class FakeImage {
  set src(u) { this.id = u.split('/').pop().replace('.webp', ''); asked.push(this.id); open.push(this); }
}
const arrive = (n = open.length) => { for (const im of open.splice(0, n)) { im.naturalWidth = 512; im.onload(); } };
const play = (s) => { for (let t = 0; t < s; t += 0.05) { now += 50; vi.advanceTimersByTime(50); const f = frame; frame = null; f?.(now); } };
const ctx = new Proxy({}, { get: (_t, k) => (k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: () => true });

function boot(search = '') {
  asked = []; open = []; frame = null; now = 0;
  window.history.replaceState(null, '', '/games/word-zapper/' + search);
  document.body.innerHTML = HTML.slice(HTML.indexOf('<body'), HTML.indexOf('<script src="../cde-l10n.js"')).replace(/<body[^>]*>/, '');
  new Function(SRC)();
  return window.WZ;
}
const start = () => document.getElementById('startBtn').click();

describe('Word Zapper photo loading', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.Image = FakeImage;
    globalThis.CDE_IC = window.CDE_IC = () => '';
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
    for (const [k, v] of [['clientWidth', 390], ['clientHeight', 664]]) Object.defineProperty(HTMLCanvasElement.prototype, k, { configurable: true, get: () => v });
    vi.stubGlobal('requestAnimationFrame', (f) => { frame = f; return 1; });
    listeners = [];
    const add = document.addEventListener.bind(document);
    vi.spyOn(document, 'addEventListener').mockImplementation((e, f, o) => { listeners.push([e, f]); add(e, f, o); });
  });
  afterEach(() => {
    for (const [e, f] of listeners) document.removeEventListener(e, f);
    vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers();
    window.Image = RealImage; delete window.CDE_IC; delete window.WZ;
    delete HTMLCanvasElement.prototype.clientWidth; delete HTMLCanvasElement.prototype.clientHeight;
  });

  it('downloads nothing until the player acts; the first touch fetches at most 4', () => {
    boot();
    play(6);
    expect(asked).toEqual([]);
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    for (let i = 0; i < 10; i++) arrive();
    expect(asked.length).toBeGreaterThan(0);
    expect(asked.length).toBeLessThanOrEqual(4);
  });

  it('START loads the easy level only, two at a time; harder photos come when their level is reached', () => {
    const WZ = boot();
    start();
    expect(asked).toHaveLength(2);
    for (let i = 0; i < 60; i++) arrive();
    expect(new Set(asked.map((id) => LV[id]))).toEqual(new Set([1]));
    expect(asked.length).toBeGreaterThan(30);
    play(0.2);
    while (WZ.dbg.tier < 2) { WZ.dbg.solveForTest(); play(1); }
    for (let i = 0; i < 60; i++) arrive();
    expect(new Set(asked.map((id) => LV[id]))).toEqual(new Set([1, 2]));
    while (WZ.dbg.tier < 4) { WZ.dbg.solveForTest(); play(1); }
    for (let i = 0; i < 60; i++) arrive();
    expect(asked.some((id) => LV[id] === 3)).toBe(true);
    expect(new Set(asked).size).toBe(asked.length); // each photo once
  });

  it('the first target waits for its photo: no blank card on a slow line', () => {
    const WZ = boot();
    start();
    play(3);
    expect(WZ.dbg.spriteCount).toBe(0);
    const first = open[0].id;
    arrive(1);
    play(0.2);
    expect(WZ.dbg.targetWord()).toBe(first);
    expect(WZ.dbg.hasTargetSprite()).toBe(true);
  });

  it('?words= from the ladder: loads that set only, also when it has no easy word', () => {
    const set = ['elephant', 'penguin', 'giraffe', 'lion', 'turtle'];
    expect(set.every((id) => LV[id] === 2)).toBe(true);
    const WZ = boot(`?words=${set.join(',')}&from=ladder`);
    start();
    for (let i = 0; i < 10; i++) arrive();
    expect([...asked].sort()).toEqual([...set].sort());
    play(0.2);
    expect(set).toContain(WZ.dbg.targetWord());
  });

  it('two photos that hang do not hold up the rest', () => {
    const WZ = boot();
    start();
    open.length = 0; // the first two never answer
    play(9);
    expect(asked.length).toBeGreaterThan(2);
    arrive(); play(1);
    expect(WZ.dbg.hasTargetSprite()).toBe(true);
  });

  it('word cards need no photo and download none', () => {
    const WZ = boot('?mode=words');
    start();
    play(1);
    expect(WZ.dbg.hasTargetSprite()).toBe(true);
    expect(asked).toEqual([]);
  });
});
