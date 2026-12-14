import { describe, it, expect, vi, afterEach } from 'vitest';

vi.mock('../utils/daysPlayed', async (orig) => ({ ...(await orig()), DAYS_PLAYED_ON: false }));

import { updateStreak } from '../utils/storage';
import { BADGES } from '../data/badges';

const base = { currentStreak: 3, longestStreak: 5, lastActiveDate: '2026-01-01', wordProgress: {} };

afterEach(() => vi.useRealTimers());

describe('days played (flag off = the way back)', () => {
  it('legacy streak is unchanged and no daysPlayed field is written', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-01-10T12:00:00'));
    const out = updateStreak(base);
    expect(out.currentStreak).toBe(1);
    expect(out.daysPlayed).toBeUndefined();
  });
  it('week_warrior still follows the streak', () => {
    const b = BADGES.find((x) => x.id === 'week_warrior');
    expect(b.nameKey).toBe('badge_week_warrior');
    expect(b.check({ currentStreak: 7 })).toBe(true);
    expect(b.check({ currentStreak: 6, daysPlayed: 50 })).toBe(false);
  });
});
