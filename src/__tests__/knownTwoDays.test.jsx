// Known split by device (src/utils/visitorArm.js, salt 'known', 11-27; from feat/known-two-days-1127 0020ca97).
// ARM 1 (the tests from 0020ca97, run with the arm forced): a word is KNOWN = right on the first try on two DIFFERENT
// local days. ARM 0 / uncounted (the last block): main's rule exactly, no new card fields, no wpV, no migration.
// Before this, updateWordSR stepped the interval on every right answer (3 in one sitting: 1 -> 3 -> 7 -> 14)
// and "mastered" / lesson completed / the map's ● all came true in one sitting. Every test below fails on
// the previous commit (the helpers it imports did not exist, or the old rule gives the opposite answer).
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  updateWordSR, isWordMastered, isKnownCard, knownCount, legacyMasteredCount, migrateWordProgress, WP_V,
} from '../utils/spaced-repetition';
import { getLessonStatus, LESSONS } from '../data/lessons';
import { masteredCount } from '../utils/learningCycle';
import { applyInboxEntries } from '../utils/wordMemory';
import { knownTopicCounts } from '../utils/mastery';
import { WORDS } from '../data/words';
import MasteryMap from '../components/MasteryMap';
import { addPlayer, saveStats, loadStats, resetPlayerProgress } from '../utils/storage';
import { setArmForTests } from '../utils/visitorArm';

vi.mock('../utils/learnBeacon', () => ({ sendLearn: vi.fn(), sendLearnBatch: vi.fn() }));

const DAY = 86400000;
const T0 = new Date(2026, 10, 26, 10, 0, 0).getTime(); // a local morning
const lesson = LESSONS[0];

beforeEach(() => setArmForTests('known', 1));
afterEach(() => setArmForTests());

const answerAll = (wp, ids, correct, now, times = 1) => {
  let out = wp;
  for (let k = 0; k < times; k++) for (const id of ids) out = updateWordSR(out, id, correct, { now: now + k * 60000 });
  return out;
};

describe('known = first-try right on two different days', () => {
  it('three right answers in one sitting: not known, interval stepped once, lesson not completed', () => {
    const wp = answerAll({}, lesson.wordIds, true, T0, 3);
    const c = wp[lesson.wordIds[0]];
    expect(c.interval).toBe(3);            // old rule: 14
    expect(c.correct).toBe(3);             // every answer still counted
    expect(isKnownCard(c)).toBe(false);
    expect(isWordMastered(wp, lesson.wordIds[0])).toBe(false);
    expect(getLessonStatus(lesson, wp)).toBe('in-progress'); // old rule: 'completed'
    expect(masteredCount({ wordProgress: wp })).toBe(0);
  });

  it('right on a second day: known, and the lesson is completed', () => {
    let wp = answerAll({}, lesson.wordIds, true, T0, 2);
    wp = answerAll(wp, lesson.wordIds, true, T0 + DAY);
    const c = wp[lesson.wordIds[0]];
    expect(c.interval).toBe(7);            // one step per day: 1 -> 3 -> 7
    expect(c.rd).toHaveLength(2);
    expect(isKnownCard(c)).toBe(true);
    expect(getLessonStatus(lesson, wp)).toBe('completed');
    expect(knownCount(wp)).toBe(lesson.wordIds.length);
  });

  it('a right answer that is not a first-try check does not count toward known', () => {
    let wp = updateWordSR({}, 'cat', true, { now: T0 });
    wp = updateWordSR(wp, 'cat', true, { now: T0 + DAY, firstTry: false }); // flashcard "I know it"
    expect(isKnownCard(wp.cat)).toBe(false);
    expect(wp.cat.interval).toBe(7);       // it still steps the review interval
  });

  it('a miss resets the interval but a known word stays known (nothing decays)', () => {
    let wp = updateWordSR({}, 'cat', true, { now: T0 });
    wp = updateWordSR(wp, 'cat', true, { now: T0 + DAY });
    wp = updateWordSR(wp, 'cat', false, { now: T0 + 2 * DAY });
    expect(wp.cat.interval).toBe(1);
    expect(isKnownCard(wp.cat)).toBe(true);
  });

  it('the legacy counter keeps the old step-every-right rule, separately', () => {
    const wp = answerAll({}, ['cat'], true, T0, 3);
    expect(wp.cat.li).toBe(14);
    expect(legacyMasteredCount(wp)).toBe(1);   // the old "mastered" series, comparable with before
    expect(knownCount(wp)).toBe(0);
  });

  it('a game-page day (word inbox) counts on its own day', () => {
    // played a game yesterday (all right), app quiz today, the inbox folds afterwards
    let wp = updateWordSR({}, 'cat', true, { now: T0 + DAY });
    wp = applyInboxEntries(wp, [{ w: 'cat', ok: true, t: T0, s: 'g-x' }], { now: T0 + DAY + 1000 });
    expect(isKnownCard(wp.cat)).toBe(true);
    // two zaps the same day are one day
    let wp2 = applyInboxEntries({}, [{ w: 'dog', ok: true, t: T0, s: 'g-x' }, { w: 'dog', ok: true, t: T0 + 5000, s: 'g-x' }], { now: T0 + 9000 });
    wp2 = applyInboxEntries(wp2, [{ w: 'dog', ok: true, t: T0 + 6000, s: 'g-x' }], { now: T0 + 9000 });
    expect(isKnownCard(wp2.dog)).toBe(false);
  });

  it('the mastery map ● counts known words, not one first-try right', () => {
    const cat = WORDS.find((w) => w.id === 'cat');
    const wordMap = { cat: { s: 2, d: '2026-11-26' } };            // legacy ● after one right answer
    const wp = updateWordSR({}, 'cat', true, { now: T0 });
    const n = knownTopicCounts(wp, wordMap, WORDS, cat.category);
    expect(n.mastered).toBe(0);
    expect(n.learning).toBe(1);
    render(<MasteryMap wordMap={wordMap} wordProgress={wp} words={WORDS} lang="en" onPickTopic={() => {}} />);
    expect(screen.getByRole('button', { name: /^Animals: 0 /i })).toBeInTheDocument();
  });
});

describe('migration (stats.wpV 1 -> 2)', () => {
  beforeEach(() => { localStorage.clear(); });

  it('old completions stay completed; old cards become known; the legacy interval is kept', () => {
    const id = addPlayer('Old', '⭐', true);
    const old = {};
    lesson.wordIds.forEach((w) => { old[w] = { lastSeen: T0, interval: 14, correct: 3, wrong: 0 }; });
    old.young = { lastSeen: T0, interval: 3, correct: 1, wrong: 0 }; // not in lesson 0
    localStorage.setItem(`childrendoenglish-player-${id}`, JSON.stringify({ totalQuizzes: 4, badges: ['first_word'], wordProgress: old }));
    const s = loadStats(id);
    expect(s.wpV).toBe(WP_V);
    expect(s.badges).toEqual(['first_word']);
    expect(s.wordProgress[lesson.wordIds[0]].known).toBe(true);
    expect(s.wordProgress[lesson.wordIds[0]].li).toBe(14);
    expect(s.wordProgress.young.known).toBeUndefined();
    expect(getLessonStatus(lesson, s.wordProgress)).toBe('completed');
    // a later miss does not take the completion away
    const after = updateWordSR(s.wordProgress, lesson.wordIds[0], false, { now: T0 + DAY });
    expect(getLessonStatus(lesson, after)).toBe('completed');
  });

  it('is idempotent and leaves v2 blobs alone', () => {
    const once = migrateWordProgress({ wordProgress: { a: { interval: 30, lastSeen: 1, correct: 5, wrong: 0 } } });
    expect(migrateWordProgress(once)).toBe(once);
    const fresh = { wpV: 2, wordProgress: { a: { interval: 14, li: 14, lastSeen: 1, correct: 3, wrong: 0, rd: ['2026-11-26'] } } };
    expect(migrateWordProgress(fresh)).toBe(fresh);
    expect(isKnownCard(fresh.wordProgress.a)).toBe(false); // a v2 card at 14 is not known without two days
  });
});

describe('reset and blocked storage', () => {
  beforeEach(() => { localStorage.clear(); });

  it('resetting a player clears the known days too', () => {
    const id = addPlayer('Kid', '⭐', true);
    let wp = updateWordSR({}, 'cat', true, { now: T0 });
    wp = updateWordSR(wp, 'cat', true, { now: T0 + DAY });
    saveStats({ ...loadStats(id), wordProgress: wp }, id);
    expect(knownCount(loadStats(id).wordProgress)).toBe(1);
    resetPlayerProgress(id);
    const s = loadStats(id);
    expect(s.wordProgress).toEqual({});
    expect(knownCount(s.wordProgress)).toBe(0);
    expect(s.wpV).toBe(WP_V);
  });
});

describe('blocked storage (in-memory copy for the visit)', () => {
  beforeEach(() => {
    vi.resetModules();
    const boom = () => { throw new DOMException('blocked', 'SecurityError'); };
    vi.stubGlobal('localStorage', { getItem: boom, setItem: boom, removeItem: boom, clear: boom, length: 0 });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('known days survive within the visit, and an old-shape copy is migrated', async () => {
    (await import('../utils/visitorArm')).setArmForTests('known', 1); // the fresh module graph reads its own arm
    const s = await import('../utils/storage');
    const sr = await import('../utils/spaced-repetition');
    const id = s.addPlayer('Dana', '🐱', true);
    let wp = sr.updateWordSR({}, 'cat', true, { now: T0 });
    wp = sr.updateWordSR(wp, 'cat', true, { now: T0 + DAY });
    s.saveStats({ ...s.loadStats(id), wordProgress: wp }, id);
    expect(sr.knownCount(s.loadStats(id).wordProgress)).toBe(1);
    const legacy = { totalQuizzes: 1, wordProgress: { dog: { lastSeen: T0, interval: 14, correct: 3, wrong: 0 } } };
    s.saveStats(legacy, id);
    const back = s.loadStats(id);
    expect(back.wpV).toBe(sr.WP_V);
    expect(back.wordProgress.dog.known).toBe(true);
  });
});

describe('arm 0 and uncounted: main\'s rule, nothing new written', () => {
  for (const arm of [0, null]) {
    it(`arm ${arm}: three right answers in one sitting = interval 14 = mastered, the lesson completed`, () => {
      setArmForTests('known', arm);
      const wp = answerAll({}, lesson.wordIds, true, T0, 3);
      const c = wp[lesson.wordIds[0]];
      expect(c).toEqual({ lastSeen: T0 + 2 * 60000, interval: 14, correct: 3, wrong: 0 }); // no rd / known / ud / li
      expect(isWordMastered(wp, lesson.wordIds[0])).toBe(true);
      expect(getLessonStatus(lesson, wp)).toBe('completed');
      expect(masteredCount({ wordProgress: wp })).toBe(lesson.wordIds.length);
      expect(knownCount(wp)).toBe(lesson.wordIds.length);
      // a miss resets and un-masters (main's rule)
      const missed = updateWordSR(wp, lesson.wordIds[0], false, { now: T0 + DAY });
      expect(missed[lesson.wordIds[0]]).toEqual({ lastSeen: T0 + DAY, interval: 1, correct: 3, wrong: 1 });
      expect(isKnownCard(missed[lesson.wordIds[0]])).toBe(false);
    });

    it(`arm ${arm}: a saved v1 blob is not migrated and a new player has no wpV`, () => {
      setArmForTests('known', arm);
      localStorage.clear();
      const id = addPlayer('Old', '⭐', true);
      const old = { cat: { lastSeen: T0, interval: 14, correct: 3, wrong: 0 } };
      localStorage.setItem(`childrendoenglish-player-${id}`, JSON.stringify({ totalQuizzes: 4, wordProgress: old }));
      const s = loadStats(id);
      expect(s.wpV).toBeUndefined();
      expect(s.wordProgress).toEqual(old);
      expect(migrateWordProgress({ wordProgress: old })).toEqual({ wordProgress: old });
      resetPlayerProgress(id);
      expect(loadStats(id).wpV).toBeUndefined();
    });

    it(`arm ${arm}: the inbox tally-only path notes no known-day; the map ● is main's wordMap`, () => {
      setArmForTests('known', arm);
      let wp = updateWordSR({}, 'cat', true, { now: T0 + DAY });
      wp = applyInboxEntries(wp, [{ w: 'cat', ok: true, t: T0, s: 'g-x' }], { now: T0 + DAY + 1000 });
      expect(wp.cat.rd).toBeUndefined();
      const wordMap = { cat: { s: 2, d: '2026-11-26' } };
      render(<MasteryMap wordMap={wordMap} wordProgress={wp} words={WORDS} lang="en" onPickTopic={() => {}} />);
      expect(screen.getByRole('button', { name: /^Animals: 1 /i })).toBeInTheDocument();
    });
  }
});
