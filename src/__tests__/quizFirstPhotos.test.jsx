// 12-22: the quiz waited for every photo of all 10 questions plus their wrong answers (1.2-1.6 MB: 7 s at 1.6 Mbps, 15 s
// on 3G) before question 1. It now waits only for what question 1 shows, loads the rest in question order behind it, and
// says so when nothing can start.
import { renderHook, act, render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';

vi.mock('../utils/sound', () => ({ playSound: vi.fn(), speakWord: vi.fn(), isTTSAvailable: () => true, initTTS: vi.fn() }));
vi.mock('../utils/learnBeacon', () => ({ sendLearn: vi.fn(), sendLearnBatch: vi.fn() }));

import useQuizFlow from '../hooks/useQuizFlow';
import LoadingScreen from '../components/LoadingScreen';
import { WORDS } from '../data/words';
import { sendLearn } from '../utils/learnBeacon';

// Every photo request, held until the test answers it: net.done('cat') / net.done('cat', false).
const net = { asked: [], open: new Map(), auto: null };
net.done = (id, ok = true) => { const im = net.open.get(id); net.open.delete(id); if (ok) im.onload(); else im.onerror(); };
class FakeImage {
  set src(url) {
    const id = url.split('/').pop().replace('.webp', '');
    net.asked.push(id); net.open.set(id, this);
    if (net.auto) queueMicrotask(() => net.open.has(id) && net.done(id, net.auto(id)));
  }
}
const RealImage = globalThis.Image;
const SET = WORDS.filter((w) => w.category === 'animals').slice(0, 10);
const stats = { totalQuizzes: 3, wordProgress: {}, uiLanguage: 'en', badges: [], bestScores: {}, unlockedLevels: ['beginner'], quizHistory: [], dailyGoal: { date: null, wordsReviewed: 0 } };
const flush = () => act(async () => { for (let i = 0; i < 15; i++) await new Promise((r) => setTimeout(r, 1)); });
const flow = () => {
  const navigate = vi.fn();
  const h = renderHook(() => useQuizFlow({ stats, setStats: vi.fn(), navigate }));
  return { navigate, q: h.result };
};
const onLine = (v) => Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => v });

describe('question 1 waits only for its own photos', () => {
  beforeAll(() => Promise.all([import('../utils/letterFilter'), import('../utils/i18n')])); // startQuiz imports them on first use
  beforeEach(() => { net.asked = []; net.open.clear(); net.auto = null; globalThis.Image = FakeImage; vi.clearAllMocks(); });
  afterEach(() => { globalThis.Image = RealImage; delete navigator.onLine; });

  it('picture mode: one photo, then the quiz opens; the wrong answers (words) are never downloaded', async () => {
    const { navigate, q } = flow();
    act(() => { q.current.startQuiz(null, 'image', SET, 'ladder'); });
    await flush();
    expect(net.asked).toHaveLength(1);
    expect(navigate).toHaveBeenLastCalledWith('loading');
    net.auto = () => true;
    net.done(net.asked[0]);
    await flush();
    expect(navigate).toHaveBeenLastCalledWith('imageQuiz');
    expect(q.current.quizWords).toHaveLength(10);
    expect(net.asked).toEqual(q.current.quizWords.map((w) => w.id)); // question order, and no distractor photo
  });

  for (const [mode, state] of [['word', 'wordQuiz'], ['audio', 'audioQuiz'], ['listen', 'listenMatchQuiz']]) {
    it(`${mode} mode: the four pictures of question 1, then the rest one at a time in question order`, async () => {
      const { navigate, q } = flow();
      act(() => { q.current.startQuiz(null, mode, SET, 'ladder'); });
      await flush();
      expect(net.asked).toHaveLength(4);
      expect(navigate).toHaveBeenLastCalledWith('loading');
      [...net.asked].forEach((id) => net.done(id));
      await flush();
      expect(navigate).toHaveBeenLastCalledWith(state);
      const [q1, q2] = q.current.quizWords;
      expect(net.asked.slice(0, 4).sort()).toEqual([q1, ...q1._distractors].map((w) => w.id).sort());
      expect(net.asked).toHaveLength(5); // one background photo at a time
      expect(net.asked[4]).toBe(q2.id);
    });
  }

  it('a later photo that fails neither stops the loading behind it nor removes the question', async () => {
    const { q } = flow();
    let first = null;
    net.auto = (id) => { first ??= id; return id === first; };
    act(() => { q.current.startQuiz(null, 'image', SET, 'ladder'); });
    await flush(); await flush();
    expect(q.current.quizWords).toHaveLength(10);
    expect(net.asked).toHaveLength(10);
  });

  it('question 1 whose photo is missing is dropped and the next question leads', async () => {
    const { navigate, q } = flow();
    let bad = null;
    net.auto = (id) => { bad ??= id; return id !== bad; };
    act(() => { q.current.startQuiz(null, 'image', SET, 'ladder'); });
    await flush();
    expect(navigate).toHaveBeenLastCalledWith('imageQuiz');
    expect(q.current.quizWords.map((w) => w.id)).not.toContain(bad);
    expect(q.current.quizWords).toHaveLength(9);
  });

  it('offline: only the questions whose photos are on the device are asked', async () => {
    onLine(false);
    const have = new Set(SET.slice(0, 4).map((w) => w.id));
    net.auto = (id) => have.has(id);
    const { navigate, q } = flow();
    act(() => { q.current.startQuiz(null, 'image', SET, 'ladder'); });
    await flush();
    expect(navigate).toHaveBeenLastCalledWith('imageQuiz');
    expect(q.current.quizWords.map((w) => w.id).sort()).toEqual([...have].sort());
  });

  it('quitting stops the background loading', async () => {
    const { q } = flow();
    act(() => { q.current.startQuiz(null, 'image', SET, 'ladder'); });
    await flush();
    net.done(net.asked[0]);
    await flush();
    expect(net.asked).toHaveLength(2);
    act(() => { q.current.handleQuizComplete({ score: 0, total: 0, mode: 'image', answers: [], quit: true }); });
    net.done(net.asked[1]);
    await flush();
    expect(net.asked).toHaveLength(2);
  });

  it('no photo at all: the loading screen says so, no quiz_start is counted, and retry starts the same set', async () => {
    const { navigate, q } = flow();
    net.auto = () => false;
    act(() => { q.current.startQuiz(null, 'image', SET, 'ladder'); });
    await flush();
    expect(navigate).toHaveBeenLastCalledWith('loading'); // not a silent return to the menu
    expect(q.current.loadFailed).toBe(true);
    expect(sendLearn).not.toHaveBeenCalled();
    net.auto = () => true;
    act(() => { q.current.retryQuiz(); });
    await flush();
    expect(q.current.loadFailed).toBe(false);
    expect(navigate).toHaveBeenLastCalledWith('imageQuiz');
    expect(q.current.quizWords.map((w) => w.id).sort()).toEqual(SET.map((w) => w.id).sort());
    expect(sendLearn.mock.calls.filter((c) => c[0] === 'qs')).toEqual([['qs', 'ladder_start']]);
  });

  it('a retry takes over: the first try can no longer open a second quiz', async () => {
    const { navigate, q } = flow();
    act(() => { q.current.startQuiz(null, 'image', SET, 'ladder'); });
    await flush();
    const slow = net.open.get(net.asked[0]);
    net.auto = () => true;
    act(() => { q.current.retryQuiz(); });
    await flush();
    slow.onload();
    await flush();
    expect(navigate.mock.calls.filter((c) => c[0] === 'imageQuiz')).toHaveLength(1);
  });
});

describe('LoadingScreen: the photos did not load', () => {
  it('says so, with a retry and a way back', () => {
    const onRetry = vi.fn(), onCancel = vi.fn();
    render(<LoadingScreen progress={100} failed onRetry={onRetry} onCancel={onCancel} />);
    expect(screen.getByRole('alert').textContent).toMatch(/pictures did not load/);
    fireEvent.click(screen.getByText('Retry'));
    fireEvent.click(screen.getByText('Back to Menu'));
    expect(onRetry).toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalled();
  });
});
