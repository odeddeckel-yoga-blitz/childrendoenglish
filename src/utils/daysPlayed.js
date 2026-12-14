/** @module daysPlayed — "Days played: N", a non-breakable count of distinct days with play.
 *
 * Replaces the breakable "Day streak / Best" display and the week_warrior badge rule. With DAYS_PLAYED_ON false every
 * surface is exactly as before. The count never resets and never decays; no accounts, no new identifiers. */
export const DAYS_PLAYED_ON = true;

const localDay = (value) => {
  const d = new Date(value);
  if (!value || Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Distinct days with play. A blob from before the count has no field: use the most days we can prove from what is saved
 * (longest streak, days in the quiz history, the last active day), so no child starts again from 1.
 * `except` leaves one day out: a finished quiz is in the history before its day is counted. */
export const daysPlayedCount = (stats, except = null) => {
  if (!stats) return 0;
  if (Number.isFinite(stats.daysPlayed)) return stats.daysPlayed;
  const days = new Set((stats.quizHistory || []).map((h) => localDay(h?.date)).filter((d) => d && d !== except));
  return Math.max(stats.longestStreak || 0, stats.currentStreak || 0, days.size, stats.lastActiveDate ? 1 : 0);
};

/** Count `today` once (YYYY-MM-DD, local). Same-day calls are no-ops; gaps never reset anything. */
export const bumpDaysPlayed = (stats, today) => {
  if (stats.lastActiveDate === today) return stats; // already counted today
  return { ...stats, daysPlayed: daysPlayedCount(stats, today) + 1 };
};
