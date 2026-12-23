import { DAYS_PLAYED_ON, daysPlayedCount } from '../utils/daysPlayed';
import { knownCount } from '../utils/spaced-repetition';
export const BADGES = [
  {
    id: 'first_word',
    nameKey: 'badge_first_word',
    descKey: 'badge_first_word_desc',
    icon: 'target',
    check: (stats) => stats.totalQuizzes >= 1,
  },
  {
    id: 'word_explorer',
    nameKey: 'badge_word_explorer',
    descKey: 'badge_word_explorer_desc',
    icon: 'search',
    check: (stats) => Object.keys(stats.wordProgress || {}).length >= 20,
  },
  {
    id: 'perfect_quiz',
    nameKey: 'badge_perfect_quiz',
    descKey: 'badge_perfect_quiz_desc',
    icon: 'badge-check',
    check: (stats, game) => game && game.score === game.total && game.total > 0,
  },
  {
    id: 'bookworm',
    nameKey: 'badge_bookworm',
    descKey: 'badge_bookworm_desc',
    icon: 'library',
    check: (stats) => stats.totalQuizzes >= 10,
  },
  {
    id: 'vocab_champion',
    nameKey: 'badge_vocab_champion',
    descKey: 'badge_vocab_champion_desc',
    icon: 'trophy',
    check: (stats) => {
      return knownCount(stats.wordProgress) >= 50; // known words (earned badges are never taken back)
    },
  },
  {
    id: 'week_warrior',
    nameKey: DAYS_PLAYED_ON ? 'badge_days7' : 'badge_week_warrior',
    descKey: DAYS_PLAYED_ON ? 'badge_days7_desc' : 'badge_week_warrior_desc',
    icon: 'flame',
    check: (stats) => (DAYS_PLAYED_ON ? daysPlayedCount(stats) >= 7 : stats.currentStreak >= 7),
  },
  {
    id: 'polyglot',
    nameKey: 'badge_polyglot',
    descKey: 'badge_polyglot_desc',
    icon: 'globe',
    check: (stats) => Object.keys(stats.wordProgress || {}).length >= 100,
  },
];
