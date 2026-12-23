// B1 return measurement (12-12): return counted without identifiers.
//   B1b: vis @ h1 = a browser's first trusted play tap on its first-seen day; vis @ fr1 | fr2-7 | fr8-30 = its first return.
//   B1a: nsd @ ret1~a | ret7~a = a no-setup landing device's first return on the next local day | on day 2-7.
// One flag key (cde_ret: n | h | l0 | l1, no date, no id), dropped at the browser's next new day.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { NOSETUP_ARM_ON, noteNoSetupLanding, watchLandingReturn, RET_KEY } from '../utils/noSetupGame';

const SRC = fs.readFileSync(path.resolve(import.meta.dirname, '../../public/land-beacon.js'), 'utf8');
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };
const TODAY = () => ymd(new Date());

const LISTENERS = [];
let sent = [];
// One page load of the beacon; returns its t1 (pointerdown, capture) listener.
function load(pathname = '/games/word-zapper/', on = false) {
  window.history.replaceState(null, '', pathname);
  document.body.innerHTML = '<div id="stage"></div>';
  sent = [];
  navigator.sendBeacon = vi.fn((url, body) => { sent.push(JSON.parse(body)); return true; });
  const orig = document.addEventListener;
  document.addEventListener = function (...a) { LISTENERS.push([document, ...a]); return orig.apply(this, a); };
  delete window.__cdeLand;
  // the no-setup test ended 12-22 (switch off in the shipped file); `on` runs the file as it was during the test
  try { new Function(on ? SRC.replace('var NOSETUP_RET_ON = false;', 'var NOSETUP_RET_ON = true;') : SRC)(); } finally { document.addEventListener = orig; }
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

  it('nothing but the bucket word leaves the device: no date, no flag value in any body', () => {
    localStorage.setItem('cde_seen', daysAgo(1));
    localStorage.setItem(RET_KEY, 'h,l1');
    load();
    const body = JSON.stringify(sent);
    expect(body).not.toMatch(/\d{4}-\d\d-\d\d/);
    expect(body).not.toMatch(/cde_ret|"h,l1"/);
  });
});

describe('B1a: nsd ret1 / ret7 for no-setup landing devices', () => {
  beforeEach(() => localStorage.clear());

  it.each([['l1', 1, 'nsd@ret1~1'], ['l0', 1, 'nsd@ret1~0'], ['l0', 2, 'nsd@ret7~0'], ['l1', 7, 'nsd@ret7~1'], ['l1', 8, null], ['l0', 40, null]])(
    'flag %s, back after %i days → %s, once', (flag, n, want) => {
      localStorage.setItem('cde_seen', daysAgo(n));
      localStorage.setItem(RET_KEY, flag);
      load(undefined, true);
      expect(b1()).toEqual(want ? [want] : []);
      expect(localStorage.getItem(RET_KEY)).toBeNull();
      localStorage.setItem('cde_seen', daysAgo(1));
      load();
      expect(b1()).toEqual([]);
    });

  it('a device in both cohorts sends both, in the same once-a-day vis beacon', () => {
    localStorage.setItem('cde_seen', daysAgo(1));
    localStorage.setItem(RET_KEY, 'h,l0');
    load(undefined, true);
    expect(sent.filter((b) => b.batch?.[0]?.e === 'vis').map((b) => b.batch.map((x) => `${x.e}@${x.i}`)))
      .toEqual([['vis@r1', 'vis@fr1', 'nsd@ret1~0']]);
  });

  it('as shipped (test over): a device from the test sends nothing for it, and its flag is cleared', () => {
    localStorage.setItem('cde_seen', daysAgo(1));
    localStorage.setItem(RET_KEY, 'l1');
    load();
    expect(b1()).toEqual([]);
    expect(localStorage.getItem(RET_KEY)).toBeNull();
  });

  it('the beacon switch mirrors NOSETUP_ARM_ON', () => {
    const m = /var NOSETUP_RET_ON = (true|false);/.exec(SRC);
    expect(m).not.toBeNull();
    expect(m[1] === 'true').toBe(NOSETUP_ARM_ON);
  });
});

describe('B1a: the landing sets the l<arm> flag (src/utils/noSetupGame.js)', () => {
  const now = new Date();
  const store = () => {
    const m = new Map();
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
  };

  it('first landing of a counted device, today already bucketed: flag l<arm>, once', () => {
    for (const arm of [0, 1]) {
      const s = store(); s.setItem('cde_seen', ymd(now));
      const send = vi.fn();
      expect(noteNoSetupLanding({ on: true, arm, send, store: s, now })).toEqual({ e: 'nsd', i: `land~${arm}` });
      expect(s.getItem(RET_KEY)).toBe(`l${arm}`);
      expect(noteNoSetupLanding({ on: true, arm, send, store: s, now })).toBeNull();
      expect(s.getItem(RET_KEY)).toBe(`l${arm}`);
    }
  });

  it('keeps the B1b flag beside it (n,l1); no flag when the vis day is not today, the test is off or the arm is null', () => {
    const s = store(); s.setItem('cde_seen', ymd(now)); s.setItem(RET_KEY, 'n');
    noteNoSetupLanding({ on: true, arm: 1, send: vi.fn(), store: s, now });
    expect(s.getItem(RET_KEY)).toBe('n,l1');

    const old = store(); old.setItem('cde_seen', daysAgo(1));
    noteNoSetupLanding({ on: true, arm: 0, send: vi.fn(), store: old, now });
    expect(old.getItem(RET_KEY)).toBeNull();

    const off = store(); off.setItem('cde_seen', ymd(now));
    expect(noteNoSetupLanding({ on: false, arm: 1, send: vi.fn(), store: off, now })).toBeNull();
    expect(off.getItem(RET_KEY)).toBeNull();
    expect(watchLandingReturn(null, { store: off, now })).toBe(false);
    expect(off.getItem(RET_KEY)).toBeNull();
  });

  it('a device that landed before the ship (funnel has land, no flag) is never flagged later', () => {
    const s = store(); s.setItem('cde_seen', ymd(now)); s.setItem('cde_nosetup_fn', 'land');
    expect(noteNoSetupLanding({ on: true, arm: 1, send: vi.fn(), store: s, now })).toBeNull();
    expect(s.getItem(RET_KEY)).toBeNull();
  });

  it('Delete All Data covers the key (cde_* prefix, PlayerManage.jsx)', () => {
    expect(/^(childrendoenglish-|cde[_-])/.test(RET_KEY)).toBe(true);
  });

  it('uses today in local time by default', () => {
    const s = store(); s.setItem('cde_seen', TODAY());
    expect(watchLandingReturn(1, { store: s })).toBe(true);
  });
});
