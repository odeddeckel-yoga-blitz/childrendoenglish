// A page opened with ?lang= is counted in that language (public/land-beacon.js, A2659): the game counted 64 Spanish openings of
// Feelings in 28 days and the page counter 2.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'node:fs';

const SRC = fs.readFileSync('public/land-beacon.js', 'utf8');
function langOf(url, saved) {
  localStorage.clear(); if (saved) localStorage.setItem('cde_lang', saved);
  history.replaceState(null, '', url);
  const sent = []; navigator.sendBeacon = vi.fn((u, b) => { sent.push(JSON.parse(b)); return true; });
  delete window.__cdeLand; new Function(SRC)();
  return [...new Set(sent.map((b) => b.l))];
}
describe('page counter: language of a ?lang= page', () => {
  beforeEach(() => localStorage.clear());
  it.each([
    ['/games/feelings/?lang=es', null, 'es'], ['/games/feelings/?utm_source=x&lang=he', null, 'he'], ['/games/feelings/?lang=en', 'he', 'en'],
    ['/games/feelings/', 'es', 'es'], ['/games/feelings/', null, 'en'], ['/games/feelings/?lang=xx', null, 'en'], ['/he/?lang=es', null, 'he'],
  ])('%s (saved: %s) counts as %s', (url, saved, want) => { expect(langOf(url, saved)).toEqual([want]); });
});
