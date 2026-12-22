import { renderHook, act } from '@testing-library/react';
import { sendLearn, sendLearnBatch } from '../utils/learnBeacon';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../utils/sound', () => ({
  playSound: vi.fn(),
  whenWordAudioDone: (_ms, cb) => cb(), stopWordAudio: vi.fn(),
  speakWord: vi.fn(),
  isTTSAvailable: () => true,
  initTTS: vi.fn(),
}));

vi.mock('../utils/learnBeacon', () => ({ sendLearn: vi.fn(), sendLearnBatch: vi.fn() }));

vi.mock('../utils/analytics', () => ({
  analytics: {
    quizFunnelLevel: vi.fn(),
    quizFunnelMode: vi.fn(),
    quizStart: vi.fn(),
    quizComplete: vi.fn(),
    quizQuit: vi.fn(),
    quizAnswer: vi.fn(),
  },
}));

vi.mock('../utils/images', () => ({
  preloadImages: vi.fn((_words, onProgress) => {
    onProgress(1);
    return Promise.resolve({ missing: [] });
  }),
}));

vi.mock('../data/words', async () => {
  const words = Array.from({ length: 20 }, (_, i) => ({
    id: `word_${i}`,
    word: `Word${i}`,
    category: i < 7 ? 'animals' : 'food',
    definition: `Def ${i}`,
    image: `/images/word_${i}.webp`,
    level: i < 7 ? 'beginner' : i < 14 ? 'intermediate' : 'advanced',
  }));

  return {
    WORDS: words,
    getWordsByLevel: (level) => words.filter(w => w.level === level),
    getDistractors: (word, count) =>
      words.filter(w => w.id !== word.id).slice(0, count),
    getWordById: (id) => words.find(w => w.id === id),
  };
});

// Answer stats for two mock words only (id → [answers, correct]): a fresh player's first quiz leads with them.
vi.mock('../data/cde-stats.json', () => ({ default: { words: { word_5: [100, 92], word_6: [100, 98] } } }));

import useQuizFlow from '../hooks/useQuizFlow';
import { analytics } from '../utils/analytics';
import { playSound } from '../utils/sound';

describe('useQuizFlow', () => {
  let navigate;
  let setStats;
  let baseStats;

  beforeEach(() => {
    vi.clearAllMocks();
    navigate = vi.fn();
    baseStats = {
      totalQuizzes: 0,
      quizHistory: [],
      bestScores: {},
      unlockedLevels: ['beginner'],
      wordProgress: {},
      badges: [],
      currentStreak: 0,
      bestStreak: 0,
      dailyGoal: { date: new Date().toISOString().slice(0, 10), wordsReviewed: 0 },
    };
    setStats = vi.fn((updater) => {
      if (typeof updater === 'function') {
        return updater(baseStats);
      }
      return updater;
    });
  });

  it('a cancelled start never opens its quiz, and a newer start wins over an older one', async () => {
    const { preloadImages } = await import('../utils/images');
    const gates = [];
    const slow = () => new Promise((resolve) => { gates.push(() => resolve({ missing: [] })); });
    preloadImages.mockImplementationOnce(slow).mockImplementationOnce(slow);
    const { result } = renderFlow({ totalQuizzes: 1 });
    let first;
    await act(async () => { first = result.current.startQuiz('beginner', 'image', null, 'menu'); await vi.waitFor(() => expect(gates).toHaveLength(1)); });
    act(() => { result.current.cancelStart?.(); });
    await act(async () => { gates[0](); await first; });
    expect(navigate.mock.calls.map((c) => c[0])).toEqual(['loading']);
    expect(sendLearn).not.toHaveBeenCalledWith('quiz_start', 'image');

    let older;
    await act(async () => { older = result.current.startQuiz('beginner', 'image', null, 'menu'); await vi.waitFor(() => expect(gates).toHaveLength(2)); });
    await act(async () => { await result.current.startQuiz('beginner', 'word', null, 'menu'); });
    await act(async () => { gates[1](); await older; });
    expect(navigate).toHaveBeenLastCalledWith('wordQuiz');
    expect(sendLearn).toHaveBeenCalledTimes(2); // quiz_start + qs, for the newer quiz only
  });

  const renderFlow = (statsOverride = {}) =>
    renderHook(() =>
      useQuizFlow({
        stats: { ...baseStats, ...statsOverride },
        setStats,
        navigate,
      })
    );

  // "Next quiz" = App's onPlayAgain: startQuiz(selectedLevel, selectedMode, customWords, 'again')
  const nextQuiz = (r) => act(async () => { const q = r.current; await q.startQuiz(q.selectedLevel, q.selectedMode, q.customWords, 'again'); });
  const setOf = (ids) => ids.map((k) => ({ id: `word_${k}`, word: `Word${k}`, level: k < 7 ? 'beginner' : 'intermediate', category: 'food', imageUrl: '' }));

  it.each(['map', 'missed', 'shared', 'topic', 'letter', 'mywords', 'ladder'])('Next quiz after a %s quiz draws from the same words', async (src) => {
    const { result } = renderFlow({ totalQuizzes: 3 });
    const words = setOf([0, 1, 2, 3, 4, 8, 9]);
    await act(async () => { await result.current.startQuiz(null, 'audio', words, src); });
    await nextQuiz(result);
    expect(navigate).toHaveBeenLastCalledWith('audioQuiz');
    const ids = new Set(words.map((w) => w.id));
    expect(result.current.quizWords.length).toBeGreaterThan(0);
    expect(result.current.quizWords.every((w) => ids.has(w.id))).toBe(true);
  });

  it('Next quiz after a level quiz stays in the level, whatever quiz came before it, also after "same words"', async () => {
    const { result } = renderFlow({ totalQuizzes: 3 });
    await act(async () => { await result.current.handleStartPersonalQuiz(setOf([0, 1, 2, 3, 4]), 'listen', 'letter'); });
    await act(async () => { await result.current.startQuiz('intermediate', 'image', null, 'menu'); });
    await nextQuiz(result);
    expect(new Set(result.current.quizWords.map((w) => w.level))).toEqual(new Set(['intermediate']));
    const same = result.current.quizWords.slice(0, 4);
    await act(async () => { await result.current.startQuiz('intermediate', 'image', same, undefined, result.current.customWords); });
    expect(result.current.quizWords).toHaveLength(4);
    await nextQuiz(result);
    expect(result.current.quizWords).toHaveLength(7); // the whole mock level again, not only the 4 repeated
  });

  it('initializes with null selections', () => {
    const { result } = renderFlow();
    expect(result.current.selectedLevel).toBeNull();
    expect(result.current.selectedMode).toBeNull();
    expect(result.current.quizWords).toEqual([]);
    expect(result.current.quizResults).toBeNull();
  });

  it('startQuiz sets level/mode and navigates to quiz state', async () => {
    const { result } = renderFlow();

    await act(async () => {
      await result.current.startQuiz('beginner', 'image');
    });

    expect(navigate).toHaveBeenCalledWith('loading');
    expect(navigate).toHaveBeenCalledWith('imageQuiz');
    expect(result.current.quizWords.length).toBeGreaterThan(0);
    expect(analytics.quizStart).toHaveBeenCalledWith('image', 'beginner');
  });

  it('startQuiz maps mode to correct quiz state', async () => {
    const { result } = renderFlow();

    await act(async () => {
      await result.current.startQuiz('beginner', 'word');
    });
    expect(navigate).toHaveBeenCalledWith('wordQuiz');

    navigate.mockClear();
    await act(async () => {
      await result.current.startQuiz('beginner', 'audio');
    });
    expect(navigate).toHaveBeenCalledWith('audioQuiz');

    navigate.mockClear();
    await act(async () => {
      await result.current.startQuiz('beginner', 'listen');
    });
    expect(navigate).toHaveBeenCalledWith('listenMatchQuiz');
  });

  it('handleQuizComplete updates stats and navigates to finished', async () => {
    const { result } = renderFlow();

    // Set level first
    await act(async () => {
      await result.current.startQuiz('beginner', 'image');
    });

    act(() => {
      result.current.handleQuizComplete({
        score: 8,
        total: 10,
        mode: 'image',
        answers: [
          { wordId: 'word_0', correct: true, selected: 'word_0' },
          { wordId: 'word_1', correct: false, selected: 'word_2' },
        ],
      });
    });

    expect(setStats).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('finished');
    expect(analytics.quizComplete).toHaveBeenCalledWith('image', 'beginner', 8, 10);
  });

  it('tags the quiz with where it was started (qs) on start and finish; a retry keeps the source', async () => {
    const { result } = renderFlow();
    sendLearn.mockClear();
    await act(async () => { await result.current.startQuiz('beginner', 'listen', null, 'menu'); });
    await act(async () => { await result.current.startQuiz('beginner', 'listen'); }); // loading-screen retry
    act(() => { result.current.handleQuizComplete({ score: 1, total: 1, mode: 'listen', answers: [] }); });
    const qs = sendLearn.mock.calls.filter((c) => c[0] === 'qs').map((c) => c[1].replace(/^new-/, ''));
    expect(qs).toEqual(['menu_start', 'menu_start', 'menu_done']);
  });

  it('a wrong answer reports what was picked instead (ansx target@chosen); skips and right answers do not', async () => {
    const { result } = renderFlow();
    await act(async () => { await result.current.startQuiz('beginner', 'image'); });
    sendLearnBatch.mockClear();
    act(() => {
      result.current.handleQuizComplete({
        score: 1, total: 3, mode: 'image',
        answers: [
          { wordId: 'word_0', correct: true, selected: 'word_0' },
          { wordId: 'word_1', correct: false, selected: 'word_2' },
          { wordId: 'word_3', correct: false, selected: null },
        ],
      });
    });
    const ansx = sendLearnBatch.mock.calls.map((c) => c[0]).find((b) => b.some((x) => x.e === 'ansx'));
    expect(ansx).toEqual([{ e: 'ansx', i: 'word_1@word_2' }]);
  });

  it('handleQuizComplete unlocks next level at 7/10', async () => {
    const { result } = renderFlow();

    await act(async () => {
      await result.current.startQuiz('beginner', 'image');
    });

    act(() => {
      result.current.handleQuizComplete({
        score: 7,
        total: 10,
        mode: 'image',
        answers: Array.from({ length: 10 }, (_, i) => ({
          wordId: `word_${i}`,
          correct: i < 7,
          selected: `word_${i}`,
        })),
      });
    });

    // Grab the updater function and call it
    const updater = setStats.mock.calls[0][0];
    const updated = updater(baseStats);
    expect(updated.unlockedLevels).toContain('intermediate');
  });

  it('handleQuizComplete does NOT unlock next level below 7/10', async () => {
    const { result } = renderFlow();

    await act(async () => {
      await result.current.startQuiz('beginner', 'image');
    });

    act(() => {
      result.current.handleQuizComplete({
        score: 6,
        total: 10,
        mode: 'image',
        answers: Array.from({ length: 10 }, (_, i) => ({
          wordId: `word_${i}`,
          correct: i < 6,
          selected: `word_${i}`,
        })),
      });
    });

    const updater = setStats.mock.calls[0][0];
    const updated = updater(baseStats);
    expect(updated.unlockedLevels).not.toContain('intermediate');
  });

  it('handleQuizComplete updates best score', async () => {
    const { result } = renderFlow();

    await act(async () => {
      await result.current.startQuiz('beginner', 'image');
    });

    act(() => {
      result.current.handleQuizComplete({
        score: 9,
        total: 10,
        mode: 'image',
        answers: [],
      });
    });

    const updater = setStats.mock.calls[0][0];
    const updated = updater(baseStats);
    expect(updated.bestScores.beginner).toBe(9);
  });

  it('handleQuizComplete awards first_word badge on first quiz', async () => {
    const { result } = renderFlow();

    await act(async () => {
      await result.current.startQuiz('beginner', 'image');
    });

    act(() => {
      result.current.handleQuizComplete({
        score: 5,
        total: 10,
        mode: 'image',
        answers: [],
      });
    });

    const updater = setStats.mock.calls[0][0];
    const updated = updater(baseStats);
    expect(updated.badges).toContain('first_word');
    expect(playSound).toHaveBeenCalledWith('badge');
  });

  it('handleQuizComplete awards perfect_quiz badge on 10/10', async () => {
    const { result } = renderFlow();

    await act(async () => {
      await result.current.startQuiz('beginner', 'image');
    });

    act(() => {
      result.current.handleQuizComplete({
        score: 10,
        total: 10,
        mode: 'image',
        answers: Array.from({ length: 10 }, (_, i) => ({
          wordId: `word_${i}`,
          correct: true,
          selected: `word_${i}`,
        })),
      });
    });

    const updater = setStats.mock.calls[0][0];
    const updated = updater(baseStats);
    expect(updated.badges).toContain('perfect_quiz');
  });

  it('handleQuizComplete does not duplicate existing badges', async () => {
    baseStats.badges = ['first_word'];
    baseStats.totalQuizzes = 1;
    const { result } = renderFlow();

    await act(async () => {
      await result.current.startQuiz('beginner', 'image');
    });

    act(() => {
      result.current.handleQuizComplete({
        score: 5,
        total: 10,
        mode: 'image',
        answers: [],
      });
    });

    const updater = setStats.mock.calls[0][0];
    const updated = updater(baseStats);
    const firstWordCount = updated.badges.filter(b => b === 'first_word').length;
    expect(firstWordCount).toBe(1);
  });

  it('handleQuizComplete increments totalQuizzes', async () => {
    const { result } = renderFlow();

    await act(async () => {
      await result.current.startQuiz('beginner', 'image');
    });

    act(() => {
      result.current.handleQuizComplete({
        score: 5,
        total: 10,
        mode: 'image',
        answers: [],
      });
    });

    const updater = setStats.mock.calls[0][0];
    const updated = updater(baseStats);
    expect(updated.totalQuizzes).toBe(1);
  });

  it('handleQuizComplete on quit keeps word progress but not completion rewards', async () => {
    const { result } = renderFlow();

    await act(async () => {
      await result.current.startQuiz('beginner', 'image');
    });

    act(() => {
      result.current.handleQuizComplete({
        score: 3,
        total: 4,
        mode: 'image',
        quit: true,
        answers: Array.from({ length: 4 }, (_, i) => ({
          wordId: `word_${i}`,
          correct: i < 3,
          selected: `word_${i}`,
        })),
      });
    });

    const updater = setStats.mock.calls[0][0];
    const updated = updater(baseStats);
    // Learning that happened is kept
    expect(Object.keys(updated.wordProgress)).toHaveLength(4);
    expect(updated.dailyGoal.wordsReviewed).toBe(4);
    // But nothing is counted as a completed quiz
    expect(updated.totalQuizzes).toBe(0);
    expect(updated.quizHistory).toHaveLength(0);
    expect(updated.badges).toHaveLength(0);
    expect(updated.bestScores.beginner).toBeUndefined();
    // Analytics: quit fires quiz_quit, never quiz_complete
    expect(analytics.quizQuit).toHaveBeenCalledWith('image', 'beginner', 4);
    expect(analytics.quizComplete).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('finished');
  });

  it('handleStartPersonalQuiz starts quiz with custom words', async () => {
    const customWords = Array.from({ length: 5 }, (_, i) => ({
      id: `custom_${i}`,
      word: `Custom${i}`,
      category: 'custom',
      definition: `Custom def ${i}`,
      image: `/images/custom_${i}.webp`,
    }));

    const { result } = renderFlow();

    await act(async () => {
      await result.current.handleStartPersonalQuiz(customWords, 'image');
    });

    expect(result.current.selectedMode).toBe('image');
    expect(navigate).toHaveBeenCalledWith('loading');
  });
  it('a brand-new player gets a short first quiz; later quizzes are full length', async () => {
    const fresh = renderFlow();
    await act(async () => { await fresh.result.current.startQuiz('beginner', 'image'); });
    expect(fresh.result.current.quizWords).toHaveLength(5);

    const returning = renderFlow({ totalQuizzes: 1 });
    await act(async () => { await returning.result.current.startQuiz('intermediate', 'image'); });
    expect(returning.result.current.quizWords).toHaveLength(7); // all 7 intermediate mock words
  });

  it('a brand-new player\'s first quiz leads with the pool\'s best-answered words (11-20)', async () => {
    const fresh = renderFlow();
    await act(async () => { await fresh.result.current.startQuiz('beginner', 'image'); });
    const ids = fresh.result.current.quizWords.map((w) => w.id);
    expect(ids).toHaveLength(5);
    expect(ids.slice(0, 2)).toEqual(['word_6', 'word_5']);
    expect(new Set(ids).size).toBe(5);
    ids.forEach((id) => expect(Number(id.split('_')[1])).toBeLessThan(7)); // beginner pool only
  });

  describe('first-visit funnel (onb)', () => {
    const onb = () => sendLearn.mock.calls.filter(([e]) => e === 'onb').map(([, i]) => i);
    beforeEach(() => sendLearn.mockClear());

    it('fresh player: q1_start then q1_done', async () => {
      const { result } = renderFlow();
      await act(async () => { await result.current.startQuiz('beginner', 'image'); });
      act(() => { result.current.handleQuizComplete({ score: 8, total: 10, mode: 'image', answers: [] }); });
      expect(onb()).toEqual(['q1_start', 'q1_v2', 'q1_done']);
    });

    it('fresh player who quits: q1_quit', async () => {
      const { result } = renderFlow();
      await act(async () => { await result.current.startQuiz('beginner', 'image'); });
      act(() => { result.current.handleQuizComplete({ score: 1, total: 10, mode: 'image', answers: [], quit: true }); });
      expect(onb()).toEqual(['q1_start', 'q1_v2', 'q1_quit']);
    });

    it('player with history: no onb events', async () => {
      const { result } = renderFlow({ totalQuizzes: 2 });
      await act(async () => { await result.current.startQuiz('beginner', 'image'); });
      act(() => { result.current.handleQuizComplete({ score: 8, total: 10, mode: 'image', answers: [] }); });
      expect(onb()).toEqual([]);
    });

    it('player with word progress from a quit: no onb events', async () => {
      const { result } = renderFlow({ wordProgress: { cat: { seen: 1 } } });
      await act(async () => { await result.current.startQuiz('beginner', 'image'); });
      expect(onb()).toEqual([]);
    });

    it('fresh player: each first-quiz answer reports its position and result', async () => {
      const { result } = renderFlow();
      await act(async () => { await result.current.startQuiz('beginner', 'listen'); });
      act(() => {
        result.current.handleQuizAnswer(0, 'ok');
        result.current.handleQuizAnswer(1, 'no');
        result.current.handleQuizAnswer(2, 'skip');
      });
      expect(onb()).toEqual(['q1_start', 'q1_v2', 'q1_a1_ok', 'q1_a2_no', 'q1_a3_skip']);
    });

    describe('B1 diagnostics q1_left / q1_restart', () => {
      const vis = Object.getOwnPropertyDescriptor(Document.prototype, 'visibilityState');
      let state = 'visible';
      const hide = () => { state = 'hidden'; document.dispatchEvent(new Event('visibilitychange')); state = 'visible'; };
      beforeEach(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state }); });
      afterEach(() => { delete document.visibilityState; if (vis) Object.defineProperty(Document.prototype, 'visibilityState', vis); });

      it('q1_left once when the tab hides after a first-quiz start and before any answer', async () => {
        const { result } = renderFlow();
        hide(); // no quiz yet
        await act(async () => { await result.current.startQuiz('beginner', 'image'); });
        hide(); hide();
        expect(onb()).toEqual(['q1_start', 'q1_v2', 'q1_left']);
      });
      it('no q1_left after the first answer, after the quiz ends, or for a player with history', async () => {
        const a = renderFlow();
        await act(async () => { await a.result.current.startQuiz('beginner', 'image'); });
        act(() => { a.result.current.handleQuizAnswer(0, 'ok'); });
        hide();
        const b = renderFlow();
        await act(async () => { await b.result.current.startQuiz('beginner', 'image'); });
        act(() => { b.result.current.handleQuizComplete({ score: 0, total: 5, mode: 'image', answers: [], quit: true }); });
        hide();
        const c = renderFlow({ totalQuizzes: 2 });
        await act(async () => { await c.result.current.startQuiz('beginner', 'image'); });
        hide();
        expect(onb()).not.toContain('q1_left');
      });
      it('q1_restart on the 2nd and later first-quiz starts in one page load, never on the first', async () => {
        const { result } = renderFlow();
        await act(async () => { await result.current.startQuiz('beginner', 'image'); });
        expect(onb()).not.toContain('q1_restart');
        await act(async () => { await result.current.startQuiz('beginner', 'image'); });
        await act(async () => { await result.current.startQuiz('beginner', 'audio'); });
        expect(onb().filter((x) => x === 'q1_restart')).toHaveLength(2);
        expect(onb().filter((x) => x === 'q1_start')).toHaveLength(3);
      });
    });

    it('player with history: answers send no onb events', async () => {
      const { result } = renderFlow({ totalQuizzes: 2 });
      act(() => { result.current.handleQuizAnswer(0, 'ok'); });
      expect(onb()).toEqual([]);
    });
  });
});
