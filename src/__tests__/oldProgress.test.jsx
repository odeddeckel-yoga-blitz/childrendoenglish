// Progress saved by an older version of the app, as it sits in a browser: an 11-step ladder position (stats.cycle without
// v) and v1 word cards (no wpV). Nobody may lose progress, stand on a step that is gone, or see something finished as
// unfinished. Read through loadStats, the way every screen and every player on the device gets the record.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { loadStats, savePlayerRegistry, saveStats, exportAllData, importAllData } from '../utils/storage';
import {
  migrateLadder, stepsFor, batchWords, batchCount, buildSet, openSet, outOfOrder, noteOutOfOrder, cycleOrder, cycleState,
  LADDER, LADDER_V1, CYCLE_V, ORDER_ABC, ORDER_MIX,
} from '../utils/learningCycle';
import { isKnownCard, knownCount, updateWordSR, localDay } from '../utils/spaced-repetition';
import { knownTopicCounts } from '../utils/mastery';
import { getLessonStatus, LESSONS } from '../data/lessons';
import { WORDS } from '../data/words';
import MasteryMap from '../components/MasteryMap';
import LadderMap from '../components/LadderMap';

vi.mock('../utils/learnBeacon', () => ({ sendLearn: vi.fn(), sendLearnBatch: vi.fn() }));

const DAY = 86400000;
const YESTERDAY = Date.now() - DAY;
const KEY = 'childrendoenglish-player-';
const kid = (id, over = {}) => ({ id, name: id, avatar: '🦊', canRead: true, createdAt: '2026-12-01T00:00:00Z', ...over });
const put = (players, records) => {
  savePlayerRegistry({ schemaVersion: 2, activePlayerId: players[0].id, players });
  for (const [id, r] of Object.entries(records)) localStorage.setItem(KEY + id, JSON.stringify(r));
};
const v1Card = (interval, over = {}) => ({ lastSeen: YESTERDAY, interval, correct: 2, wrong: 0, ...over });
const stepAt = (stats, canRead = true, kl = null) => {
  const { batch, stage } = cycleState(stats);
  return stepsFor(canRead, batchWords(batch, kl, cycleOrder(stats)))[stage].key;
};
/** A record of the older version: totals, badges, spelling, words and map, whatever the place on the ladder. */
const oldRecord = (over = {}) => ({
  totalQuizzes: 12, bestScores: { beginner: 9, intermediate: 0, advanced: 0 }, badges: ['first_quiz', 'streak_3'], unlockedLevels: ['beginner', 'intermediate'],
  wordProgress: { cat: v1Card(14), dog: v1Card(3), sun: v1Card(1, { wrong: 1 }) },
  wordMap: { cat: { s: 2, d: '2026-12-20' }, dog: { s: 2, d: '2026-12-24' }, sun: { s: 1, d: '2026-12-24' } },
  spelling: { cat: { ok: 4, no: 0 } }, currentStreak: 3, longestStreak: 5, lastActiveDate: localDay(YESTERDAY),
  dailyGoal: { date: null, wordsReviewed: 0 }, hasSeenOnboarding: true, uiLanguage: 'he', quizHistory: [], ...over,
});

beforeEach(() => localStorage.clear());

describe('a place on the 11-step ladder', () => {
  const OLD = LADDER_V1.map((s) => s.key);
  const NEW = { fc: 'fc', aud: 'aud', wq: 'wq', iq: 'conv', conv: 'conv', lf1: 'zap', lf2: 'zap', lf3: 'zap', forge: 'zap', sent: 'zap', zap: 'zap' };

  it('the 5 steps are among the 11, in the same order', () => {
    expect(OLD.filter((k) => LADDER.some((s) => s.key === k))).toEqual(LADDER.map((s) => s.key));
    expect(new Set(batchWords(3).map((w) => w.category)).size).toBeGreaterThan(1); // so the sorting game is in the set below
  });

  it.each(OLD.map((k, i) => [k, i]))('half-finished set, on old step %s: the same set, on the first step not done yet', (key, stage) => {
    put([kid('a')], { a: oldRecord({ cycle: { batch: 3, stage } }) });
    const s = loadStats('a');
    expect(s.cycle).toEqual({ batch: 3, stage: s.cycle.stage, v: CYCLE_V });
    expect(stepAt(s)).toBe(NEW[key]);
    expect(buildSet('batch', { stats: s }).words.map((w) => w.id)).toEqual(batchWords(3, null, ORDER_ABC).map((w) => w.id));
    // no finished step is asked for again
    const done = OLD.slice(0, stage);
    if (NEW[key] !== 'zap') expect(done).not.toContain(NEW[key]);
    // the rest of the record is as it was
    const { badges, spelling, totalQuizzes, currentStreak, unlockedLevels } = oldRecord();
    expect(s).toMatchObject({ badges, spelling, totalQuizzes, currentStreak, unlockedLevels });
  });

  it('finished sets stay finished: the next set, on its first step', () => {
    put([kid('a')], { a: oldRecord({ cycle: { batch: 5, stage: 0 } }) });
    expect(loadStats('a').cycle).toEqual({ batch: 5, stage: 0, v: CYCLE_V });
    const end = batchCount();
    put([kid('a')], { a: oldRecord({ cycle: { batch: end, stage: 0 } }) }); // every set done
    expect(loadStats('a').cycle).toEqual({ batch: end, stage: 0, v: CYCLE_V });
  });

  it('steps done out of order count: a game played early is not asked for again', () => {
    put([kid('a')], { a: oldRecord({ cycle: { batch: 3, stage: 3 }, early: { batch: 3, keys: ['conv'] } }) });
    expect(stepAt(loadStats('a'))).toBe('zap');
  });

  it('all 5 steps done and only old spelling steps left: the set is finished, the next one opens', () => {
    put([kid('a')], { a: oldRecord({ cycle: { batch: 3, stage: 6 }, early: { batch: 3, keys: ['zap'] } }) });
    const s = loadStats('a');
    expect(s.cycle).toEqual({ batch: 4, stage: 0, v: CYCLE_V });
    expect(outOfOrder(s, 4)).toEqual([]);
  });

  it('finished spelling and sentence steps keep their tick on the bonus row', () => {
    put([kid('a')], { a: oldRecord({ cycle: { batch: 3, stage: 9 } }) }); // on "sent": the letter steps and the forge are done
    const s = loadStats('a');
    expect(outOfOrder(s, 3)).toEqual(['lf1', 'forge']);
    expect(stepAt(s)).toBe('zap');
  });

  it('a set picked by the child: the ticks stay; with the 5 steps done it is finished', () => {
    const ids = ['cat', 'dog', 'apple', 'bus', 'sun', 'milk'];
    const at = (done) => { put([kid('a')], { a: oldRecord({ set: { src: 'letters', ids, done } }) }); const s = loadStats('a'); const o = openSet(s, true); return o && o.steps[o.idx].key; };
    expect(at(['fc', 'aud', 'wq', 'iq'])).toBe('conv');
    expect(at(['fc', 'aud', 'wq', 'iq', 'conv', 'lf1', 'lf2'])).toBe('zap');
    expect(at(OLD)).toBeNull();
    expect(at(['fc', 'aud', 'wq', 'iq', 'conv', 'zap'])).toBeNull();
  });

  it('a first quiz done before the flashcards, no position saved yet: the words of that quiz stay the set', () => {
    const abc = batchWords(0, null, ORDER_ABC), mix = batchWords(0, null, ORDER_MIX);
    const rec = (words) => oldRecord({ early: { batch: 0, keys: ['aud'] }, wordProgress: Object.fromEntries(words.slice(0, 5).map((w) => [w.id, v1Card(3)])) });
    put([kid('a'), kid('b')], { a: rec(abc), b: rec(mix) });
    for (const [id, words] of [['a', abc], ['b', mix]]) {
      const s = loadStats(id);
      expect(buildSet('batch', { stats: s }).words.map((w) => w.id), id).toEqual(words.map((w) => w.id));
      expect(stepAt(s)).toBe('fc');
      expect(outOfOrder(s, 0)).toEqual(['aud']);
    }
    // a step done early from now on saves the position, so the question never comes up again
    expect(noteOutOfOrder({}, 0, 'aud')).toEqual({ cycle: { batch: 0, stage: 0, v: CYCLE_V, ord: ORDER_MIX }, early: { batch: 0, keys: ['aud'] } });
  });

  it('a second player who does not read yet, with known letters: placed by their own 4 steps', () => {
    const pre = ['fc', 'aud', 'conv', 'zap'], kl = ['s', 'm', 'b', 't', 'c'];
    expect(new Set(batchWords(1, kl).map((w) => w.category)).size).toBeGreaterThan(1);
    pre.forEach((key, stage) => {
      put([kid('a'), kid('b', { canRead: false, knownLetters: kl })], {
        a: oldRecord({ cycle: { batch: 2, stage: 2 } }), b: oldRecord({ cycle: { batch: 1, stage } }),
      });
      expect(stepAt(loadStats('b'), false, kl)).toBe(key);
      expect(loadStats('b').cycle.batch).toBe(1);
      expect(stepAt(loadStats('a'))).toBe('wq');
    });
  });

  it('a record of the 5-step ladder comes back as it is, and moving a record twice changes nothing', () => {
    for (const stats of [{}, { cycle: { batch: 2, stage: 3, v: CYCLE_V } }, { cycle: { batch: 1, stage: 4, v: CYCLE_V, ord: 'mix' }, early: { batch: 1, keys: ['lf1'] } }]) {
      expect(migrateLadder(stats)).toBe(stats);
    }
    const once = migrateLadder(oldRecord({ cycle: { batch: 3, stage: 9 } }));
    expect(migrateLadder(once)).toBe(once);
    expect(migrateLadder(undefined)).toBeUndefined();
  });

  it('broken positions open a real step', () => {
    for (const cycle of [{}, { batch: 2 }, { batch: 0, stage: 99 }, { batch: 0, stage: -3 }]) {
      put([kid('a')], { a: oldRecord({ cycle }) });
      expect(stepAt(loadStats('a')), JSON.stringify(cycle)).toBeTruthy();
    }
  });
});

describe('words saved under the older rule (one right answer = ● on the map, 14 days = mastered)', () => {
  const lesson = LESSONS[0];
  const topic = WORDS.find((w) => w.id === lesson.wordIds[0]).category;
  const all = (interval) => Object.fromEntries(lesson.wordIds.map((id) => [id, v1Card(interval)]));
  const dots = Object.fromEntries(lesson.wordIds.map((id) => [id, { s: 2, d: '2026-12-20' }]));

  it('mastered words stay known and a completed lesson stays completed, also after a later miss', () => {
    put([kid('a')], { a: oldRecord({ wordProgress: all(14), wordMap: dots }) });
    const { wordProgress } = loadStats('a');
    expect(knownCount(wordProgress)).toBe(lesson.wordIds.length);
    expect(getLessonStatus(lesson, wordProgress)).toBe('completed');
    expect(getLessonStatus(lesson, updateWordSR(wordProgress, lesson.wordIds[0], false))).toBe('completed');
  });

  it('every ● on the topic map stays ●, also after more answers; "known words" does not jump', () => {
    put([kid('a')], { a: oldRecord({ wordProgress: all(3), wordMap: dots }) });
    const s = loadStats('a');
    const n = lesson.wordIds.length;
    expect(knownTopicCounts(s.wordProgress, s.wordMap, WORDS, topic).mastered).toBe(n);
    expect(knownCount(s.wordProgress)).toBe(0);
    const later = updateWordSR(updateWordSR(s.wordProgress, lesson.wordIds[0], false), lesson.wordIds[1], true);
    expect(knownTopicCounts(later, s.wordMap, WORDS, topic).mastered).toBe(n);
    render(<MasteryMap wordMap={s.wordMap} wordProgress={s.wordProgress} words={WORDS} lang="en" onPickTopic={() => {}} />);
    expect(document.querySelector(`[data-topic="${topic}"]`).getAttribute('aria-label')).toContain(`: ${n} `);
  });

  it('a word right on its last day needs one more day, not two; a missed word starts over', () => {
    put([kid('a')], { a: oldRecord() });
    const { wordProgress: wp } = loadStats('a');
    expect(isKnownCard(wp.dog)).toBe(false);
    expect(isKnownCard(updateWordSR(wp, 'dog', true, { now: YESTERDAY }).dog)).toBe(false); // the same day again
    expect(isKnownCard(updateWordSR(wp, 'dog', true).dog)).toBe(true);
    expect(isKnownCard(updateWordSR(wp, 'sun', true).sun)).toBe(false);
    // the review plan is untouched
    for (const [id, c] of Object.entries(oldRecord().wordProgress)) expect(wp[id]).toMatchObject({ lastSeen: expect.any(Number), interval: c.interval, correct: c.correct, wrong: c.wrong });
  });

  it('a record already on the two-day rule comes back byte for byte', () => {
    const rec = oldRecord({
      wpV: 2, cycle: { batch: 1, stage: 2, v: CYCLE_V, ord: 'mix' }, early: { batch: 1, keys: ['conv'] }, set: { src: 'surprise', ids: ['cat', 'dog', 'sun', 'bus'], done: ['fc'] },
      wordProgress: { cat: { ...v1Card(14), li: 14, rd: [localDay(YESTERDAY)] }, dog: { ...v1Card(7), li: 7, ud: localDay(YESTERDAY), rd: ['2026-12-01', '2026-12-02'], known: true } },
    });
    put([kid('a')], { a: rec });
    const s = loadStats('a');
    for (const k of Object.keys(rec)) expect(JSON.stringify(s[k]), k).toBe(JSON.stringify(rec[k]));
    expect(isKnownCard(s.wordProgress.cat)).toBe(false);
  });
});

describe('the other ways a record comes in', () => {
  const old = () => oldRecord({ cycle: { batch: 3, stage: 7 } });
  const expectMoved = (s) => {
    expect(s.cycle).toEqual({ batch: 3, stage: 4, v: CYCLE_V });
    expect(s.wpV).toBe(2);
    expect(s.wordProgress.cat.known).toBe(true);
  };

  it('a backup file exported by the older version', () => {
    put([kid('a')], { a: old() });
    const file = JSON.parse(JSON.stringify(exportAllData()));
    localStorage.clear();
    expect(importAllData(file).success).toBe(true);
    expectMoved(loadStats('a'));
  });

  it('a record from before the players', () => {
    localStorage.setItem('childrendoenglish-stats', JSON.stringify(old()));
    expectMoved(loadStats());
  });

  describe('blocked storage', () => {
    beforeEach(() => {
      vi.resetModules();
      const boom = () => { throw new DOMException('blocked', 'SecurityError'); };
      vi.stubGlobal('localStorage', { getItem: boom, setItem: boom, removeItem: boom, clear: boom, key: boom, length: 0 });
      vi.spyOn(console, 'warn').mockImplementation(() => {});
    });
    afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

    it('the copy kept for the visit is moved for its own player, and a new player starts on step 1', async () => {
      const s = await import('../utils/storage');
      const id = s.addPlayer('Dana', '🐱', false);
      expect(s.loadStats(id).cycle).toBeUndefined();
      expect(s.loadStats(id).wpV).toBe(2);
      s.saveStats(oldRecord({ cycle: { batch: 3, stage: 2 } }), id); // a pre-reader's 3rd of 4 steps
      expect(s.loadStats(id).cycle).toEqual({ batch: 3, stage: 2, v: CYCLE_V });
      expect(s.loadStats(id).wordProgress.cat.known).toBe(true);
    });
  });

  it('what is loaded and saved again is stable', () => {
    put([kid('a')], { a: old() });
    saveStats(loadStats('a'), 'a');
    const first = localStorage.getItem(KEY + 'a');
    saveStats(loadStats('a'), 'a');
    expect(localStorage.getItem(KEY + 'a')).toBe(first);
  });
});

it('the step map shows the 5 steps, their explainer and the bonus row', () => {
  render(<LadderMap lang="en" setWords={batchWords(3)} currentStepKey="zap" doneKeys={['fc', 'aud', 'wq', 'conv', 'lf1']}
    bonusSteps={[{ key: 'lf1', labelKey: 'stepLetterFix1' }]} bonusDoneKeys={['lf1']} onStartStep={() => {}} onPickSet={() => {}} onBack={() => {}} />);
  expect(screen.getByText('How the 5 steps work')).toBeInTheDocument();
  for (const l of ['Flashcards', 'Listen & Pick', 'Word Quiz', 'Category Conveyor', 'Word Zapper']) expect(screen.getByText(l)).toBeInTheDocument();
  expect(screen.queryByText('Image Quiz')).toBeNull();
  expect(screen.getByTestId('ladder-bonus').querySelector('.bg-emerald-600')).not.toBeNull(); // ticked
});
