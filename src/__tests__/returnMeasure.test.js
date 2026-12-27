// B1 return measurement (12-12): return counted without identifiers.
//   B1b: vis @ h1 = a browser's first trusted play tap on its first-seen day; vis @ fr1 | fr2-7 | fr8-30 = its first return.
// One flag key (cde_ret: n | h, no date, no id), dropped at the browser's next new day.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

const SRC = fs.readFileSync(path.resolve(import.meta.dirname, '../../public/land-beacon.js'), 'utf8');
const RET_KEY = 'cde_ret';
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };

const LISTENERS = [];
let sent = [];
// One page load of the beacon; returns its t1 (pointerdown, capture) listener.
function load(pathname = '/games/word-zapper/') {
  window.history.replaceState(null, '', pathname);
  document.body.innerHTML = '<div id="stage"></div>';
  sent = [];
  navigator.sendBeacon = vi.fn((url, body) => { sent.push(JSON.parse(body)); return true; });
  const orig = document.addEventListener;
  document.addEventListener = function (...a) { LISTENERS.push([document, ...a]); return orig.apply(this, a); };
  delete window.__cdeLand;
  try { new Function(SRC)(); } finally { document.addEventListener = orig; }
  const t1 = LISTENERS.filter(([t, type, , opt]) => t === document && type === 'pointerdown' && opt === true).map((x) => x[2]).pop();
  return () => t1({ isTrusted: true, target: document.getElementById('stage') });
}
afterEach(() => { for (const [t, type, fn, opt] of LISTENERS.splice(0)) t.removeEventListener(type, fn, opt); });
const items = (ev) => sent.flatMap((b) => b.batch || []).filter((x) => !ev || x.e === ev).map((x) => `${x.e}@${x.i}`);
const b1 = () => items().filter((s) => /^(vis@(h1|fr)|nsd@ret)/.test(s));

describe('B1b: h1 and first-return buckets (public/land-beacon.js)', () => {
  beforeEach(() => localStorage.clear());

  it('a new browser: vis new + flag n; its first play tap that day sends t1 + vis h1 once, flag → h', () => {
    const tap = load();
    expect(items('vis')).toEqual(['vis@new']);
    expect(localStorage.getItem(RET_KEY)).toBe('n');
    tap();
    expect(items()).toContain('t1@g-word-zapper');
    expect(b1()).toEqual(['vis@h1']);
    expect(localStorage.getItem(RET_KEY)).toBe('h');
    const tap2 = load(); // a second page the same day
    tap2();
    expect(b1()).toEqual([]);
  });

  it.each([[1, 'fr1'], [2, 'fr2-7'], [7, 'fr2-7'], [8, 'fr8-30'], [30, 'fr8-30'], [31, null], [45, null]])(
    'a browser with h1, back after %i days → %s, then the flag is gone and nothing repeats', (n, fr) => {
      localStorage.setItem('cde_seen', daysAgo(n));
      localStorage.setItem(RET_KEY, 'h');
      load();
      expect(b1()).toEqual(fr ? [`vis@${fr}`] : []);
      expect(localStorage.getItem(RET_KEY)).toBeNull();
      localStorage.setItem('cde_seen', daysAgo(1));
      load();
      expect(b1()).toEqual([]);
    });

  it('first seen but never tapped that day: no h1 later, the n flag is dropped at the next day', () => {
    load();
    localStorage.setItem('cde_seen', daysAgo(1)); // the next day
    const tap = load();
    expect(localStorage.getItem(RET_KEY)).toBeNull();
    tap();
    expect(b1()).toEqual([]);
  });

  it('a browser seen before the ship (cde_seen, no flag) never sends h1 or fr', () => {
    localStorage.setItem('cde_seen', daysAgo(3));
    const tap = load();
    tap();
    expect(items('vis')).toEqual(['vis@r2-7']);
    expect(localStorage.getItem(RET_KEY)).toBeNull();
  });

  it('a tab left open past midnight (cde_seen is not today) sends no h1', () => {
    const tap = load();
    localStorage.setItem('cde_seen', daysAgo(1));
    tap();
    expect(b1()).toEqual([]);
    expect(localStorage.getItem(RET_KEY)).toBe('n');
  });

  it('an untrusted (scripted) event never sets h1', () => {
    load();
    const t1 = LISTENERS.filter(([, type, , opt]) => type === 'pointerdown' && opt === true).map((x) => x[2]).pop();
    t1({ isTrusted: false, target: document.getElementById('stage') });
    expect(b1()).toEqual([]);
    expect(localStorage.getItem(RET_KEY)).toBe('n');
  });

  // The Spanish privacy page names the count (privacyReturnCount.test.js ties the two together).
  it.each(['/es/', '/es/juegos/', '/games/word-zapper/?lang=es'])('a Spanish page (%s) counts the first tap and the first return like every other page, once', (url) => {
    const tap = load(url);
    tap();
    // a page without a game has no play tap, in every language: it only notes that the browser is new
    const game = url.startsWith('/games/');
    expect(b1()).toEqual(game ? ['vis@h1'] : []);
    expect(localStorage.getItem(RET_KEY)).toBe(game ? 'h' : 'n');
    localStorage.setItem('cde_seen', daysAgo(1));
    localStorage.setItem(RET_KEY, 'h');
    load(url);
    expect(b1()).toEqual(['vis@fr1']);
    expect(localStorage.getItem(RET_KEY)).toBeNull();
    load(url);
    expect(b1()).toEqual([]);
  });

  it('nothing but the bucket word leaves the device: no date, no flag value in any body', () => {
    localStorage.setItem('cde_seen', daysAgo(1));
    localStorage.setItem(RET_KEY, 'h');
    load();
    const body = JSON.stringify(sent);
    expect(body).not.toMatch(/\d{4}-\d\d-\d\d/);
    expect(body).not.toMatch(/cde_ret|"h"/);
  });
});

describe('the keys of ended comparisons leave the browser', () => {
  beforeEach(() => localStorage.clear());
  const ENDED = { kit_arm_ladder: '0.25', kit_arm_known: '0.75', kit_arm_nosetup: '0.1', cde_ladder_fn: '2', cde_known_fn: 'ans,ret', cde_nosetup_fn: 'land', 'cde-wkn': '{"p":["a"],"w":["cat"]}' };

  it('any page removes them and touches nothing else', () => {
    const kept = { 'childrendoenglish-player-a': '{"totalQuizzes":3}', cde_lang: 'he', cde_internal: '1', other_fn: 'x' };
    for (const [k, v] of Object.entries({ ...ENDED, ...kept })) localStorage.setItem(k, v);
    load();
    for (const k of Object.keys(ENDED)) expect(localStorage.getItem(k), k).toBeNull();
    for (const [k, v] of Object.entries(kept)) expect(localStorage.getItem(k), k).toBe(v);
  });

  it('a landing flag left by one of them (l0 / l1) sends nothing and is dropped on the next new day', () => {
    localStorage.setItem('cde_seen', daysAgo(1));
    localStorage.setItem(RET_KEY, 'h,l1');
    load();
    expect(b1()).toEqual(['vis@fr1']);
    expect(localStorage.getItem(RET_KEY)).toBeNull();
  });

  it('blocked storage: the page still loads', () => {
    const real = globalThis.localStorage;
    const boom = () => { throw new Error('blocked'); };
    Object.defineProperty(globalThis, 'localStorage', { value: { getItem: boom, setItem: boom, removeItem: boom, key: boom, get length() { return boom(); } }, writable: true, configurable: true });
    try { expect(() => load()).not.toThrow(); } finally { Object.defineProperty(globalThis, 'localStorage', { value: real, writable: true, configurable: true }); }
  });
});
