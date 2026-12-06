// Push method v2 read tooling (kit PATTERNS §3g, owner OK 11-11): the counts exporter's rows and the pre-push
// unit-lock fingerprints. The lock check must catch a title/meta change on a held SEO page, ignore what changes
// every build (copyright year, the daily game), and use the same page keys as the beacon.
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { toRows } from '../../tools/reads/counts.mjs';
import { pageKey, fingerprint, changedUnits } from '../../tools/reads/locks.mjs';
import { toArmRows, armTotals } from '../../tools/reads/ladder-arm-counts.mjs';
import * as knownCounts from '../../tools/reads/known-arm-counts.mjs';
import * as missCounts from '../../tools/reads/misshelp-arm-counts.mjs';
import * as nosetupCounts from '../../tools/reads/nosetup-arm-counts.mjs';

const read = { id: 'step4-prepost', units: ['vocabulary_word'], start: '2026-11-16' };

describe('counts exporter rows', () => {
  it('n = views, k = the metric; treat = the read units, ctrl = the rest; pre/post split at the start day', () => {
    const rows = toRows([
      { day: '2026-11-15', ev: 'pg', item: 'vocabulary_word', n: 50 }, { day: '2026-11-15', ev: 'act', item: 'vocabulary_word', n: 12 },
      { day: '2026-11-16', ev: 'pg', item: 'vocabulary_word', n: 40 }, { day: '2026-11-16', ev: 'act', item: 'vocabulary_word', n: 14 },
      { day: '2026-11-16', ev: 'pg', item: 'vocabulary_animals', n: 9 }, { day: '2026-11-16', ev: 's15', item: 'vocabulary_animals', n: 3 },
    ], read);
    expect(rows).toEqual([
      { unit: 'vocabulary_word', day: '2026-11-15', group: 'treat', phase: 'pre', n: 50, k: 12 },
      { unit: 'vocabulary_animals', day: '2026-11-16', group: 'ctrl', phase: 'post', n: 9, k: 0 },
      { unit: 'vocabulary_word', day: '2026-11-16', group: 'treat', phase: 'post', n: 40, k: 14 },
    ]);
  });
  it('prefix units, a ctrl filter, and k never above n', () => {
    const rows = toRows([
      { day: '2026-11-16', ev: 'pg', item: 'printable-flashcards_food', n: 2 }, { day: '2026-11-16', ev: 'act', item: 'printable-flashcards_food', n: 3 },
      { day: '2026-11-16', ev: 'pg', item: 'units_jet-1', n: 5 }, { day: '2026-11-16', ev: 'pg', item: 'games', n: 7 },
    ], { units: ['printable-flashcards*'], start: '2026-11-11' }, { ctrl: ['units*'] });
    expect(rows.map((r) => `${r.unit}:${r.group}:${r.n}:${r.k}`)).toEqual(['printable-flashcards_food:treat:2:2', 'units_jet-1:ctrl:5:0']);
  });
});

describe('ladder-next arm counts (split by device, 11-27)', () => {
  const tallies = [
    { day: '2026-12-01', ev: 'cyd', item: 'start1~0', lang: 'he', n: 10 }, { day: '2026-12-01', ev: 'cyd', item: 'start1~1', lang: 'he', n: 12 },
    { day: '2026-12-01', ev: 'cyd', item: 'done1~1', lang: 'he', n: 3 }, { day: '2026-12-01', ev: 'cyd', item: 'done1~0', lang: 'he', n: 1 },
    { day: '2026-12-02', ev: 'cyd', item: 'start2~1', lang: 'he', n: 2 }, { day: '2026-12-01', ev: 'cyc_done', item: 'b0~1', lang: 'he', n: 4 },
    { day: '2026-12-01', ev: 'cyc_start', item: 'b0~1', lang: 'he', n: 30 }, { day: '2026-12-01', ev: 'cyc_start', item: 'b0', lang: 'he', n: 99 },
  ];
  it('n = devices with a first set start, k = first-set finishes per arm and language (post-only A/B rows)', () => {
    expect(toArmRows(tallies)).toEqual([
      { unit: 'he', day: '2026-12-01', arm: 0, phase: 'post', n: 10, k: 1 },
      { unit: 'he', day: '2026-12-01', arm: 1, phase: 'post', n: 12, k: 3 },
    ]);
    expect(toArmRows(tallies, { metric: 'start2' }).find((r) => r.day === '2026-12-02')).toEqual({ unit: 'he', day: '2026-12-02', arm: 1, phase: 'post', n: 0, k: 2 });
    expect(toArmRows(tallies, { metric: 'done' }).find((r) => r.arm === 1).k).toBe(4);
  });
  it('totals per arm skip unsuffixed (uncounted) tallies', () => {
    const t = armTotals(tallies);
    expect(t[1]).toEqual({ start1: 12, done1: 3, start2: 2, cyc_done: 4, cyc_start: 30 });
    expect(t[0]).toEqual({ start1: 10, done1: 1 });
  });
});

describe('known arm counts (split by device, salt known: tools/reads/known-arm-counts.mjs)', () => {
  const T = (day, ev, item, n, lang = 'he') => ({ day, ev, item, lang, n });
  const t = [T('2026-12-01', 'kna', 'ok~0', 30), T('2026-12-01', 'kna', 'no~0', 10), T('2026-12-01', 'kna', 'ok~1', 33),
    T('2026-12-01', 'kna', 'no~1', 7), T('2026-12-01', 'knd', 'ans~1', 50), T('2026-12-01', 'knd', 'ret~1', 6), T('2026-12-01', 'wkn', 'n1~1', 4),
    T('2026-12-01', 'wkn', 'n2-5~1', 3), T('2026-12-01', 'kna', 'ok', 99), T('2026-12-01', 'cyd', 'start1~1', 12)];
  it('acc = later-day first tries right (kna ok / ok+no); ret = devices back to an earlier-day word; wkn per answering device', () => {
    expect(knownCounts.toArmRows(t)).toEqual([
      { unit: 'he', day: '2026-12-01', arm: 0, phase: 'post', n: 40, k: 30 },
      { unit: 'he', day: '2026-12-01', arm: 1, phase: 'post', n: 40, k: 33 },
    ]);
    expect(knownCounts.toArmRows(t, { metric: 'ret' }).map((r) => [r.arm, r.n, r.k])).toEqual([[1, 50, 6]]);
    expect(knownCounts.toArmRows(t, { metric: 'wkn' }).map((r) => [r.arm, r.n, r.k])).toEqual([[1, 50, 7]]);
    expect(() => knownCounts.toArmRows(t, { metric: 'nope' })).toThrow();
  });
  it('totals per arm skip unsuffixed (uncounted) tallies and other splits\' events', () => {
    const tot = knownCounts.armTotals(t);
    expect(tot[0]).toEqual({ acc: { n: 40, k: 30 } });
    expect(tot[1]).toEqual({ acc: { n: 40, k: 33 }, ret: { n: 50, k: 6 }, wkn: { n: 50, k: 7 } });
  });
});

describe('misshelp arm counts (split by device, salt misshelp: tools/reads/misshelp-arm-counts.mjs)', () => {
  const T = (day, ev, item, n, lang = 'he') => ({ day, ev, item, lang, n });
  const t = [T('2026-12-01', 'l1n_ok', 'cat~0', 3), T('2026-12-01', 'l1n_ok', 'dog~0', 2), T('2026-12-01', 'l1n_no', 'cat~0', 5),
    T('2026-12-01', 'l1n_ok', 'cat~1', 6), T('2026-12-01', 'l1n_no', 'dog~1', 4), T('2026-12-01', 'mhd', 'miss~1', 30),
    T('2026-12-01', 'mhd', 'next~1', 9), T('2026-12-01', 'mhs', 'image~1', 70), T('2026-12-01', 'l1n_ok', 'cat', 50),
    T('2026-12-01', 'l1h', 'cat', 8), T('2026-12-01', 'kna', 'ok~1', 11)];
  it('next = a missed word\'s next first try right (l1n_ok / ok+no, ~a only); back = devices; cards = a descriptor', () => {
    expect(missCounts.toArmRows(t)).toEqual([
      { unit: 'he', day: '2026-12-01', arm: 0, phase: 'post', n: 10, k: 5 },
      { unit: 'he', day: '2026-12-01', arm: 1, phase: 'post', n: 10, k: 6 },
    ]);
    expect(missCounts.toArmRows(t, { metric: 'back' }).map((r) => [r.arm, r.n, r.k])).toEqual([[1, 30, 9]]);
    expect(missCounts.toArmRows(t, { metric: 'cards' }).map((r) => [r.arm, r.n, r.k])).toEqual([[1, 30, 70]]);
    expect(() => missCounts.toArmRows(t, { metric: 'gloss' })).toThrow();
  });
  it('totals per arm skip main\'s plain l1n / l1h and other splits\' events', () => {
    const tot = missCounts.armTotals(t);
    expect(tot[0]).toEqual({ next: { n: 10, k: 5 } });
    expect(tot[1]).toEqual({ next: { n: 10, k: 6 }, back: { n: 30, k: 9 }, cards: { n: 30, k: 70 } });
  });
});

describe('nosetup arm counts (split by device, salt nosetup: tools/reads/nosetup-arm-counts.mjs)', () => {
  const T = (day, ev, item, n, lang = 'en') => ({ day, ev, item, lang, n });
  const t = [T('2026-12-08', 'nsd', 'land~0', 40), T('2026-12-08', 'nsd', 'land~1', 42), T('2026-12-08', 'nsd', 'tap~1', 15),
    T('2026-12-08', 'nsf', 'app~0', 14), T('2026-12-08', 'nsf', 'page~0', 2), T('2026-12-08', 'nsf', 'app~1', 9),
    T('2026-12-08', 'nsf', 'door~1', 12), T('2026-12-08', 'nsf', 'page~1', 1), T('2026-12-08', 'nsd', 'land', 99),
    T('2026-12-08', 'knd', 'ans~1', 50)];
  it('ans = landing devices with a first answer (nsf any / nsd land); tap and where per arm', () => {
    expect(nosetupCounts.toArmRows(t)).toEqual([
      { unit: 'en', day: '2026-12-08', arm: 0, phase: 'post', n: 40, k: 16 },
      { unit: 'en', day: '2026-12-08', arm: 1, phase: 'post', n: 42, k: 22 },
    ]);
    expect(nosetupCounts.toArmRows(t, { metric: 'tap' }).map((r) => [r.arm, r.n, r.k])).toEqual([[0, 40, 0], [1, 42, 15]]);
    expect(nosetupCounts.toArmRows(t, { metric: 'door' }).map((r) => [r.arm, r.n, r.k])).toEqual([[0, 40, 0], [1, 42, 12]]);
    expect(nosetupCounts.toArmRows(t, { metric: 'app' }).map((r) => [r.arm, r.k])).toEqual([[0, 14], [1, 9]]);
    expect(() => nosetupCounts.toArmRows(t, { metric: 'nope' })).toThrow();
  });
  it('totals per arm skip unsuffixed (uncounted) tallies and other splits\' events', () => {
    const tot = nosetupCounts.armTotals(t);
    expect(tot[0].ans).toEqual({ n: 40, k: 16 });
    expect(tot[1]).toEqual({ ans: { n: 42, k: 22 }, tap: { n: 42, k: 15 }, app: { n: 42, k: 9 }, door: { n: 42, k: 12 }, page: { n: 42, k: 1 } });
  });
});

describe('unit-lock fingerprints', () => {
  const page = (title, desc, body, year = 2026) => `<html><head><title>${title}</title><meta name="description" content="${desc}">` +
    `<link rel="canonical" href="https://childrendoenglish.com/vocabulary/food/spanish/"></head><body><h1>Comida</h1><p>${body}</p>` +
    `<script>x()</script><footer>&copy; ${year} Children Do English</footer></body></html>`;
  it('seo lane: a title or description change is caught, a body change is not', () => {
    const a = fingerprint(page('70 palabras', 'd', 'b'), 'seo');
    expect(fingerprint(page('71 palabras', 'd', 'b'), 'seo')).not.toBe(a);
    expect(fingerprint(page('70 palabras', 'd2', 'b'), 'seo')).not.toBe(a);
    expect(fingerprint(page('70 palabras', 'd', 'other body'), 'seo')).toBe(a);
  });
  it('pages lane: body text counts; the copyright year and scripts do not', () => {
    const a = fingerprint(page('t', 'd', 'b'), 'pages');
    expect(fingerprint(page('t', 'd', 'b', 2027), 'pages')).toBe(a);
    expect(fingerprint(page('t', 'd', 'b2'), 'pages')).not.toBe(a);
  });
  it('changedUnits: a changed, added or removed page marks its unit', () => {
    const snap = { vocabulary_food_spanish: { '/vocabulary/food/spanish/': 'a' }, he: { '/he/': 'b' } };
    expect(changedUnits(snap, { vocabulary_food_spanish: { '/vocabulary/food/spanish/': 'a' }, he: { '/he/': 'b' } })).toEqual([]);
    expect(changedUnits(snap, { vocabulary_food_spanish: { '/vocabulary/food/spanish/': 'x' }, he: { '/he/': 'b' } })).toEqual(['vocabulary_food_spanish']);
    expect(changedUnits(snap, { vocabulary_food_spanish: { '/vocabulary/food/spanish/': 'a' } })).toEqual(['he']);
  });
  it('page keys match the beacon (public/land-beacon.js)', () => {
    const src = fs.readFileSync(path.resolve(import.meta.dirname, '../../public/land-beacon.js'), 'utf8');
    expect(src).toContain("key = (seg.join('_') || 'root').toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 40);");
    expect(pageKey('/vocabulary/animals/cat/')).toBe('vocabulary_word');
    expect(pageKey('/vocabulary/animals/spanish/')).toBe('vocabulary_animals_spanish');
    expect(pageKey('/he/')).toBe('he');
    expect(pageKey('/')).toBe('root');
  });
});
