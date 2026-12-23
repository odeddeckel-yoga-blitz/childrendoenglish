// B1b site D1/D7 for the optimizer (tools/learning/return-rate.mjs): fr ÷ h1, lagged so each cohort is complete.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { returnRates, returnRateLine, visDaySummary } from '../../tools/learning/return-rate.mjs';

const R = (day, item, n) => ({ day, item, n });

describe('returnRates', () => {
  const today = '2026-12-31';
  it('D1 = fr1 the day after ÷ h1, counting h1 only up to 2 days ago', () => {
    // h1 days 12-03..12-29 (fr1 then up to 12-30, the last complete day); 12-30's h1 and 12-31's fr1 wait
    const rows = [R('2026-12-28', 'h1', 10), R('2026-12-29', 'fr1', 3), R('2026-12-29', 'h1', 50), R('2026-12-30', 'fr1', 40),
      R('2026-12-30', 'h1', 7), R('2026-12-31', 'fr1', 7), R('2026-12-03', 'fr1', 9)];
    const { d1 } = returnRates(rows, { today, days: 28 });
    expect(d1).toMatchObject({ h1: 60, ret: 43, from: '2026-12-03', to: '2026-12-29' });
  });
  it('lags: an h1 day whose next day is not complete is left out of D1, and D7 waits 8 days', () => {
    const rows = [R('2026-12-20', 'h1', 20), R('2026-12-21', 'fr1', 4), R('2026-12-24', 'fr2-7', 6), R('2026-12-27', 'fr2-7', 2),
      R('2026-12-30', 'h1', 99), R('2026-12-31', 'fr1', 99), R('2026-12-25', 'fr8-30', 5)];
    const { d1, d7 } = returnRates(rows, { today, days: 28 });
    expect(d1.h1).toBe(20); expect(d1.ret).toBe(4); expect(d1.rate).toBeCloseTo(0.2);
    expect(d7).toMatchObject({ h1: 20, ret: 4 + 6 + 2, to: '2026-12-23' });
    expect(d7.rate).toBeCloseTo(0.6);
  });
  it('fr2-7 outside [A+2, B+7] (today is incomplete) is left out; no h1 → rate null', () => {
    const rows = [R('2026-12-10', 'h1', 10), R('2026-12-17', 'fr2-7', 1), R('2026-12-31', 'fr2-7', 9), R('2026-12-04', 'fr2-7', 9)];
    expect(returnRates(rows, { today, days: 28 }).d7.ret).toBe(1);
    const none = returnRates([], { today, days: 28 });
    expect(none.d1.rate).toBeNull(); expect(none.d7.rate).toBeNull();
    expect(returnRateLine(none)).toMatch(/^D1 n\/a .* · D7 n\/a/);
  });
  it('a window shorter than the lag has no cohort', () => {
    expect(returnRates([R('2026-12-30', 'h1', 5)], { today, days: 1 }).d1).toMatchObject({ h1: 0, rate: null });
  });
  it('prints percentages with the counts', () => {
    const rows = [R('2026-12-01', 'h1', 8), R('2026-12-02', 'fr1', 2)];
    expect(returnRateLine(returnRates(rows, { today, days: 40 }))).toMatch(/^D1 25\.0% \(2\/8, h1 days 2026-11-21\.\.2026-12-29\) · D7 25\.0% \(2\/8/);
  });
});

describe('browser-days (A2623)', () => {
  const rows = [{ item: 'new', n: 78 }, { item: 'r1', n: 15 }, { item: 'r2-7', n: 7 }, { item: 'h1', n: 20 }, { item: 'fr1', n: 3 }];
  it('counts a day once: first-play and first-return marks are not visitors', () => {
    expect(visDaySummary(rows)).toMatchObject({ total: 100, returning: 22 });
  });
  it('the reports take their total from here, never from every vis row', () => {
    for (const f of ['optimizer.mjs', 'standing-sections.mjs']) {
      const src = readFileSync(`tools/learning/${f}`, 'utf8');
      expect(src, f).toMatch(/visDaySummary\(/);
      expect(src, f).not.toMatch(/of\('vis'\)\.reduce|x\.nw/);
    }
  });
});
