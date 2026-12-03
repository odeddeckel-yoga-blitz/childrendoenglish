// The known split's beacons (src/utils/knownTally.js, salt 'known', 11-27). wkn ("word became known", from
// fix/learn-followups-1127 5de618c8) is treatment-only and carries ~1; kna / knd go in both arms. All fail on
// origin/main da292973 (the module and the events do not exist there).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { noteKnownWords, noteKnownAnswers, knownBucket, WKN_KEY, _resetKnownTallyMemory } from '../utils/knownTally';
import { setArmForTests, fnKey } from '../utils/visitorArm';
import { updateWordSR } from '../utils/spaced-repetition';

const DAY = 86400000;
const T0 = new Date(2026, 10, 26, 16, 0, 0).getTime();
const mkStore = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };
const right = (wp, id, t) => updateWordSR(wp, id, true, { now: t });

describe('knownTally: one wkn per word per device when the two-day rule first marks it known', () => {
  let store, send;
  beforeEach(() => { _resetKnownTallyMemory(); store = mkStore(); send = vi.fn(); setArmForTests('known', 1); });
  afterEach(() => setArmForTests());

  it('first sight of a player seeds silently; a word known on day 2 sends one wkn, never again', () => {
    let wp = right({}, 'cat', T0);
    expect(noteKnownWords(wp, 'p1', { store, send })).toBe(0); // seed (nothing known yet)
    expect(noteKnownWords(wp, 'p1', { store, send })).toBe(0); // one right day only: not known
    wp = right(wp, 'cat', T0 + DAY);
    expect(noteKnownWords(wp, 'p1', { store, send })).toBe(1);
    expect(send).toHaveBeenCalledWith([{ e: 'wkn', i: 'n1~1' }]);
    expect(noteKnownWords(wp, 'p1', { store, send })).toBe(0); // StrictMode re-run / next render
    wp = updateWordSR(wp, 'cat', false, { now: T0 + 2 * DAY }); // a slip keeps it known: no second event
    expect(noteKnownWords(wp, 'p1', { store, send })).toBe(0);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('no word id or player id goes out: only the bucket of the device count', () => {
    const wp = { a: { known: true }, b: { known: true }, c: { known: true } };
    noteKnownWords({}, 'p1', { store, send });
    noteKnownWords(wp, 'p1', { store, send });
    expect(send.mock.calls[0][0]).toEqual([{ e: 'wkn', i: 'n1~1' }, { e: 'wkn', i: 'n2-5~1' }, { e: 'wkn', i: 'n2-5~1' }]);
    expect(JSON.stringify(send.mock.calls)).not.toMatch(/"(a|b|c|p1)"/);
  });

  it('words a player already knew (or migrated from interval >= 14) are seeded, not reported', () => {
    const wp = { a: { known: true }, b: { interval: 14, lastSeen: T0, correct: 5, wrong: 0 } };
    expect(noteKnownWords(wp, 'p1', { store, send })).toBe(0);
    expect(JSON.parse(store.getItem(WKN_KEY)).w.sort()).toEqual(['a', 'b']);
    expect(send).not.toHaveBeenCalled();
  });

  it('once per word per DEVICE: a second player knowing the same word sends nothing for it', () => {
    noteKnownWords({}, 'p1', { store, send });
    noteKnownWords({ cat: { known: true } }, 'p1', { store, send });
    noteKnownWords({}, 'p2', { store, send });
    noteKnownWords({ cat: { known: true }, dog: { known: true } }, 'p2', { store, send });
    expect(send.mock.calls.map((c) => c[0])).toEqual([[{ e: 'wkn', i: 'n1~1' }], [{ e: 'wkn', i: 'n2-5~1' }]]);
  });

  it('no player id: nothing recorded or sent', () => {
    expect(noteKnownWords({ cat: { known: true } }, null, { store, send })).toBe(0);
    expect(store.getItem(WKN_KEY)).toBeNull();
  });

  it('storage blocked: never throws, and the visit copy stops a double send', () => {
    const boom = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(() => noteKnownWords({}, 'p1', { store: boom, send })).not.toThrow();
    expect(noteKnownWords({ cat: { known: true } }, 'p1', { store: boom, send })).toBe(1);
    expect(noteKnownWords({ cat: { known: true } }, 'p1', { store: boom, send })).toBe(0);
  });

  it('buckets', () => {
    expect([1, 2, 5, 6, 10, 11, 25, 26, 50, 51, 100, 101, 500].map(knownBucket))
      .toEqual(['n1', 'n2-5', 'n2-5', 'n6-10', 'n6-10', 'n11-25', 'n11-25', 'n26-50', 'n26-50', 'n51-100', 'n51-100', 'n101p', 'n101p']);
  });
});

describe('wkn is the treatment\'s: arm 0 / uncounted send none', () => {
  beforeEach(() => _resetKnownTallyMemory());
  for (const arm of [0, null]) {
    it(`arm ${arm}: no wkn, no device record`, () => {
      const store = mkStore(), send = vi.fn();
      noteKnownWords({}, 'p1', { store, send, arm });
      expect(noteKnownWords({ cat: { known: true, interval: 14 } }, 'p1', { store, send, arm })).toBe(0);
      expect(send).not.toHaveBeenCalled();
      expect(store.getItem(WKN_KEY)).toBeNull();
    });
  }
});

describe('kna / knd: later-day first tries, both arms', () => {
  const card = (t, correct = 1, wrong = 0) => ({ lastSeen: t, interval: 3, correct, wrong });
  for (const arm of [0, 1]) {
    it(`arm ${arm}: a word met yesterday answered today = kna ok|no~${arm}; same-day = only the ans funnel`, () => {
      const store = mkStore(), sent = [];
      const send = (ev) => sent.push(...ev.map((x) => `${x.e}:${x.i}`));
      const prev = { cat: card(T0), dog: card(T0), ant: card(T0 + DAY - 60000) };
      const next = { cat: card(T0 + DAY, 2), dog: card(T0 + DAY, 1, 1), ant: card(T0 + DAY, 2), bee: card(T0 + DAY) };
      expect(noteKnownAnswers(prev, next, { arm, send, store }).map((x) => x.i)).toEqual([`ok~${arm}`, `no~${arm}`]);
      expect(sent).toEqual([`knd:ans~${arm}`, `knd:ret~${arm}`, `kna:ok~${arm}`, `kna:no~${arm}`]);
      sent.length = 0;
      // the next day: kna again, the funnel steps are once per device
      noteKnownAnswers(next, { ...next, cat: card(T0 + 2 * DAY, 3) }, { arm, send, store });
      expect(sent).toEqual([`kna:ok~${arm}`]);
      expect(store.getItem(fnKey('known'))).toBe('ans,ret');
    });
  }

  it('same-day answers and an older inbox tally (lastSeen not moved) are no later-day probe; uncounted = nothing', () => {
    const store = mkStore(), send = vi.fn();
    const prev = { cat: card(T0) };
    expect(noteKnownAnswers(prev, { cat: card(T0 + 3600000, 2) }, { arm: 1, send, store })).toEqual([]);
    expect(noteKnownAnswers({ cat: card(T0 + DAY) }, { cat: { ...card(T0 + DAY), correct: 2 } }, { arm: 1, send, store })).toEqual([]);
    const s2 = mkStore(), send2 = vi.fn();
    expect(noteKnownAnswers(prev, { cat: card(T0 + DAY, 2) }, { arm: null, send: send2, store: s2 })).toEqual([]);
    expect(send2).not.toHaveBeenCalled();
  });

  it('the two arms write the same kna for the same answers (only the interval rule differs)', () => {
    const a0 = updateWordSR(updateWordSR({}, 'cat', true, { now: T0, v2: false }), 'cat', true, { now: T0 + DAY, v2: false });
    const a1 = updateWordSR(updateWordSR({}, 'cat', true, { now: T0, v2: true }), 'cat', true, { now: T0 + DAY, v2: true });
    const prev0 = updateWordSR({}, 'cat', true, { now: T0, v2: false }), prev1 = updateWordSR({}, 'cat', true, { now: T0, v2: true });
    expect(noteKnownAnswers(prev0, a0, { arm: 0, send: vi.fn(), store: mkStore() })).toEqual([{ e: 'kna', i: 'ok~0' }]);
    expect(noteKnownAnswers(prev1, a1, { arm: 1, send: vi.fn(), store: mkStore() })).toEqual([{ e: 'kna', i: 'ok~1' }]);
  });
});
