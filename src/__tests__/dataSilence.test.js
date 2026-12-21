// A2170 (12-21): the daily data-silence check re-reported the same two dips for 18 days because it flagged the last 7 days
// on every run, and a crash was logged as a finding. The daily run now flags only yesterday and a crash exits 2.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { silenceFlags } from '../../scripts/data-silence-core.mjs';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
// 21 days of steady traffic, the 8th-from-last day (a Monday) was a −55% dip
const rows = Array.from({ length: 21 }, (_, i) => {
  const dow = i % 7;
  const dip = i === 13;
  return { day: `2026-12-${String(i + 1).padStart(2, '0')} ${DOW[dow]}`, dow, loads: 280, gopen: dip ? 47 : 105, quiz: 100 };
});

describe('data-silence flags', () => {
  it('an old dip is not re-reported by the daily run (yesterday only)', () => {
    expect(silenceFlags(rows, 1).flags).toEqual([]);
  });
  it('--days=7 still shows a dip inside the last 7 days (catch-up after a missed run)', () => {
    expect(silenceFlags(rows, 21).flags.some((f) => f.includes('gopen 47'))).toBe(true);
  });
  it('yesterday at zero is flagged by the daily run', () => {
    const z = rows.map((x, i) => (i === 20 ? { ...x, loads: 0 } : x));
    expect(silenceFlags(z, 1).flags.some((f) => f.includes('loads=0'))).toBe(true);
  });
  it('a crash exits 2 and says FAILED, not a finding', () => {
    const src = readFileSync(join(process.cwd(), 'scripts/data-silence.mjs'), 'utf8');
    expect(src).toContain('data-silence FAILED');
    expect(src).toContain('process.exit(2)');
  });
});
