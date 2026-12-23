import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';

import { updateStreak } from '../utils/storage';
import { BADGES } from '../data/badges';
import { t } from '../utils/i18n';
import dp from '../utils/i18n-daysplayed';
import ProgressDashboard from '../components/ProgressDashboard';
import { DAYS_PLAYED_ON, daysPlayedCount } from '../utils/daysPlayed';

const at = (iso) => { vi.useFakeTimers(); vi.setSystemTime(new Date(iso)); };
afterEach(() => { vi.useRealTimers(); localStorage.clear(); });

describe('days played (flag on)', () => {
  it('is on', () => { expect(DAYS_PLAYED_ON).toBe(true); });
  it('counts distinct days, same day once, and does not reset after a gap', () => {
    let s = { currentStreak: 0, longestStreak: 0, lastActiveDate: null };
    at('2026-01-10T12:00:00'); s = updateStreak(s); expect(s.daysPlayed).toBe(1);
    s = updateStreak(s); expect(s.daysPlayed).toBe(1);
    at('2026-01-11T12:00:00'); s = updateStreak(s); expect(s.daysPlayed).toBe(2);
    at('2026-02-20T12:00:00'); s = updateStreak(s);
    expect(s.currentStreak).toBe(1);   // legacy streak data may break...
    expect(s.daysPlayed).toBe(3);      // ...the count never does
  });
  it('an existing player keeps the days we can prove: the longest streak', () => {
    at('2026-03-01T12:00:00');
    const old = { currentStreak: 1, longestStreak: 4, lastActiveDate: '2026-02-20' };
    expect(daysPlayedCount(old)).toBe(4);
    expect(updateStreak(old).daysPlayed).toBe(5);
  });
  it('an existing player keeps the days in the quiz history, and today counts once', () => {
    at('2026-03-01T12:00:00');
    const day = (d, h = 10) => ({ date: new Date(2026, 1, d, h).toISOString() });
    const old = { currentStreak: 1, longestStreak: 1, lastActiveDate: '2026-02-20', quizHistory: [day(2), day(2, 12), day(9), day(20)] };
    expect(daysPlayedCount(old)).toBe(3);
    // useQuizFlow adds today's quiz to the history before the day is counted
    const s = updateStreak({ ...old, quizHistory: [...old.quizHistory, { date: new Date().toISOString() }] });
    expect(s.daysPlayed).toBe(4);
    expect(updateStreak(s).daysPlayed).toBe(4);
  });
  it('bad history dates and a new player do not break the count', () => {
    expect(daysPlayedCount({ quizHistory: [{}, { date: 'x' }, null] })).toBe(0);
    expect(daysPlayedCount(null)).toBe(0);
  });
  it('badge uses days played, not streak', () => {
    const b = BADGES.find((x) => x.id === 'week_warrior');
    expect(b.check({ daysPlayed: 7, currentStreak: 0 })).toBe(true);
    expect(b.check({ daysPlayed: 6, currentStreak: 9 })).toBe(false);
    expect(b.nameKey).toBe('badge_days7');
  });
  it('he and es exist for every en key', () => {
    for (const l of ['he', 'es']) expect(Object.keys(dp[l]).sort()).toEqual(Object.keys(dp.en).sort());
    expect(t('daysPlayedLabel', 'es')).toBe(dp.es.daysPlayedLabel);
    expect(t('daysPlayedLabel', 'he')).toBe(dp.he.daysPlayedLabel);
  });
  it('renders Days Played with no streak or Best wording', () => {
    const { container } = render(<ProgressDashboard stats={{ currentStreak: 2, longestStreak: 9, daysPlayed: 12, wordProgress: {} }} lang="en" onBack={() => {}} />);
    expect(screen.getByText('Days Played')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/streak|best/i);
  });
  for (const k of Object.keys(dp.en)) {
    it(`en string ${k} has no streak wording`, () => { expect(dp.en[k]).not.toMatch(/streak|in a row/i); });
  }
});
