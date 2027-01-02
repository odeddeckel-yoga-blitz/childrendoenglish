// The page counter (public/land-beacon.js) counts a game page in the language the child sees there. A game takes its language
// from the ?lang= mark of the address first, then from the saved choice (public/games/cde-l10n.js). The page counter read only
// the saved choice, so a game opened from a Hebrew page (…/?lang=he) was counted as English in every tally of that file.
// The Spanish "not counted, nothing kept" switches must stay as narrow as they were.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (f) => readFileSync(join(import.meta.dirname, '..', '..', f), 'utf8');
const SRC = read('public/land-beacon.js'), L10N = read('public/games/cde-l10n.js');

// One page load. Returns what was sent and a way to make the first trusted tap.
function open(url, saved) {
  if (saved) localStorage.setItem('cde_lang', saved);
  window.history.replaceState(null, '', url);
  document.body.innerHTML = '<button id="b">x</button>';
  const sent = [], on = [];
  Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: (u, b) => { sent.push(JSON.parse(b)); return true; } });
  const add = vi.spyOn(document, 'addEventListener').mockImplementation((t, f) => on.push([t, f]));
  vi.spyOn(document, 'removeEventListener').mockImplementation((t, f) => { const i = on.findIndex((x) => x[0] === t && x[1] === f); if (i >= 0) on.splice(i, 1); });
  vi.spyOn(window, 'addEventListener').mockImplementation(() => {});
  delete window.__cdeLand;
  new Function(SRC)();
  add.mockRestore();
  const tap = () => { for (const [t, f] of [...on]) if (t === 'pointerdown') f({ type: 'pointerdown', isTrusted: true, target: document.querySelector('#b') }); };
  const names = () => sent.flatMap((x) => (x.batch || []).map((y) => y.e));
  return { sent, tap, names, langs: () => [...new Set(sent.map((x) => x.l))] };
}
// The language the game itself shows for the same address and saved choice.
function shown(url, saved) {
  localStorage.clear(); if (saved) localStorage.setItem('cde_lang', saved);
  window.history.replaceState(null, '', url);
  new Function(L10N)();
  return window.CDE_LANG;
}

beforeEach(() => localStorage.clear());
afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); window.history.replaceState(null, '', '/'); });

describe('a game page is counted in the language it shows', () => {
  it.each([
    ['?lang=he', null, 'he'], ['?lang=he', 'es', 'he'], ['?lang=en', 'he', 'en'], ['?lang=es', null, 'es'], ['?lang=es', 'he', 'es'],
    ['', 'he', 'he'], ['', null, 'en'], ['?topic=animals&lang=he', null, 'he'], ['?lang=xx', 'he', 'he'],
  ])('/games/sound-pairs/%s with saved %s: every tally says %s, as the game does', (q, saved, want) => {
    const url = `/games/sound-pairs/${q}`;
    expect(shown(url, saved)).toBe(want);
    localStorage.clear();
    const p = open(url, saved);
    p.tap();
    expect(p.sent.length).toBeGreaterThan(1);
    expect(p.names()).toContain('t1');
    expect(p.langs()).toEqual([want]);
  });
  it('a saved Arabic choice is counted as before, and an Arabic mark in the address changes nothing', () => {
    expect(open('/games/sound-pairs/', 'ar').langs()).toEqual(['ar']);
    localStorage.clear();
    expect(open('/games/sound-pairs/?lang=ar', 'he').langs()).toEqual(['he']);
  });
  it('only game pages read the mark: other pages count as before', () => {
    expect(open('/vocabulary/animals/dog/?lang=he').langs()).toEqual(['en']);
    localStorage.clear();
    expect(open('/he/english-games/?lang=en').langs()).toEqual(['he']);
    localStorage.clear();
    expect(open('/games/animals/?lang=he').langs()).toEqual(['en']);   // a topic page, not a game
    localStorage.clear();
    expect(open('/games/?lang=he').langs()).toEqual(['en']);
  });
});

describe('the Spanish switches stay as narrow as they were', () => {
  const ES_ARR = /var ARR_ES = true/.test(SRC), ES_RET = /var RET_ES = true/.test(SRC);
  // A browser whose saved language is Spanish, or a page with the Spanish mark: whatever language is counted now.
  it.each([['?lang=he', 'es'], ['?lang=en', 'es'], ['?lang=es', 'he'], ['?lang=es', null], ['', 'es']])(
    '/games/read-it/%s with saved %s: no arrival, no first-return note', (q, saved) => {
      localStorage.setItem('cde_ret', 'h');
      localStorage.setItem('cde_seen', '2000-01-01');
      const p = open(`/games/read-it/${q}`, saved);
      p.tap();
      if (!ES_ARR) expect(p.names()).not.toContain('arr');
      if (!ES_RET) {
        expect(localStorage.getItem('cde_ret')).toBeNull();
        expect(p.sent.flatMap((x) => x.batch || []).filter((y) => y.e === 'vis').map((y) => y.i)).toEqual(['r31p']);
      }
    });
  it('a new browser on a Hebrew-marked game keeps its counts', () => {
    const p = open('/games/read-it/?lang=he');
    p.tap();
    expect(p.names()).toContain('arr');
    expect(localStorage.getItem('cde_ret')).toBe('h');   // first seen today (n) and the first play tap (h1)
  });
  it('no new count name, no new key on the device', () => {
    const before = new Set(['cde_lang', 'cde_seen', 'cde_ret', 'cde_played']);
    const p = open('/games/read-it/?lang=he', 'es');
    p.tap();
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
    expect(keys.filter((k) => !before.has(k))).toEqual([]);
    const known = new Set(['vis', 't1', 'arr', 'rets', 'g2', 'g3', 'hop', 'vp', 'cwv', 'jserr', 'jserx', 'jserrsig', 'aie', 'aiv', 'pg', 'act', 's15']);
    expect(p.names().filter((e) => !known.has(e))).toEqual([]);
  });
});
