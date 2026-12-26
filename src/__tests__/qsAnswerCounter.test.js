/**
 * Map / letter answer counter (12-19 trace; REMOVE with the sender and the api pin on 2027-02-28).
 * ~35% of non-es map-started quizzes and ~12% of letter-started ones start but never finish; qs start/done/quit
 * can't say where they stop. qs <map|letter>_a<n> = such a quiz reached first-try answer n (1-10), daily totals only.
 * Kid-safety gate: only the source and the answer number; no identifier, no result, nothing new stored on the device,
 * crawlers and owner devices skipped like every other learn beacon.
 */
import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { sendLearn } from '../utils/learnBeacon';

const calls = [];
vi.mock('@neondatabase/serverless', () => ({
  neon: () => Object.assign(async (strings, ...values) => { calls.push({ sql: strings.join('?'), values }); return []; },
    { query: async (text, params) => { calls.push({ sql: text, values: params }); return []; } }),
}));
vi.mock('../utils/sound', () => ({
  playSound: vi.fn(), whenWordAudioDone: (_ms, cb) => cb(), stopWordAudio: vi.fn(), speakWord: vi.fn(),
  isTTSAvailable: () => true, initTTS: vi.fn(),
}));
vi.mock('../utils/learnBeacon', () => ({ sendLearn: vi.fn(), sendLearnBatch: vi.fn() }));
vi.mock('../utils/analytics', () => ({
  analytics: { quizFunnelLevel: vi.fn(), quizFunnelMode: vi.fn(), quizStart: vi.fn(), quizComplete: vi.fn(), quizQuit: vi.fn(), quizAnswer: vi.fn() },
}));
vi.mock('../utils/images', () => ({ preloadImages: vi.fn((_w, onProgress) => { onProgress(1); return Promise.resolve({ missing: [] }); }) }));
vi.mock('../data/words', async () => {
  const words = Array.from({ length: 20 }, (_, i) => ({
    id: `word_${i}`, word: `Word${i}`, category: 'animals', definition: `Def ${i}`, image: `/images/word_${i}.webp`,
    level: i < 7 ? 'beginner' : i < 14 ? 'intermediate' : 'advanced',
  }));
  return { WORDS: words, CATEGORIES: ['animals'], getWordsByLevel: (l) => words.filter((w) => w.level === l), getDistractors: (w, n) => words.filter((x) => x.id !== w.id).slice(0, n), getWordById: (id) => words.find((w) => w.id === id) };
});
vi.mock('../data/cde-stats.json', () => ({ default: { words: {} } }));

import useQuizFlow from '../hooks/useQuizFlow';

const BROWSER = { host: 'childrendoenglish.com', origin: 'https://childrendoenglish.com', 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' };
const BOT = { host: 'childrendoenglish.com', origin: 'https://childrendoenglish.com', 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' };
const res = () => { const r = { code: 0 }; r.status = (c) => { r.code = c; return r; }; r.end = () => r; r.json = (b) => { r.body = b; return r; }; return r; };

async function post(items, headers = BROWSER) {
  vi.resetModules();
  globalThis.process.env.CDE_DATABASE_URL = 'postgres://x';
  const { default: handler } = await import('../../api/land.js');
  calls.length = 0;
  const r = res();
  await handler({ method: 'POST', headers, body: { batch: items.map((i) => ({ e: 'qs', i })), l: 'en' } }, r);
  expect(r.code).toBe(204);
  return calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
}

describe('api/land qs answer-counter pin', () => {
  it('stores <map|letter>_a1..a10 and keeps every existing qs start-source item', async () => {
    const ok = ['map_a1', 'map_a5', 'map_a10', 'letter_a1', 'letter_a10', 'new-ladder_start', 'map_start', 'new-map_quit', 'letter_done', 'today_start', 'personal_done', 'new-mywords_start'];
    expect(await post(ok)).toEqual(ok.map((i) => `qs:${i}`));
  });

  it('drops every other answer-counter shape (other source, n outside 1-10, a result, an arm, an id)', async () => {
    const bad = ['menu_a3', 'ladder_a1', 'new-map_a2', 'map_a0', 'map_a11', 'map_a01', 'letter_a3_ok', 'map_a3~1', 'map_a3@cat', 'map_a3_x7f2'];
    expect(await post(bad)).toEqual([]);
  });

  it('a crawler UA never stores a qs row (one bot_ev tally only)', async () => {
    await post(['map_a1', 'letter_a2'], BOT);
    const learn = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql));
    expect(learn).toHaveLength(1);
    expect(learn[0].sql).toMatch(/'bot_ev', 'batch'/);
    expect(learn[0].values).not.toContain('qs');
  });
});

describe('useQuizFlow qs answer counter', () => {
  const stats = { totalQuizzes: 3, quizHistory: [], bestScores: {}, unlockedLevels: ['beginner'], wordProgress: { word_0: { seen: 1 } }, badges: [], currentStreak: 0, bestStreak: 0, dailyGoal: { date: '2026-12-19', wordsReviewed: 0 } };
  const render = () => renderHook(() => useQuizFlow({ stats, setStats: vi.fn(), navigate: vi.fn() }));
  const qsAnswers = () => sendLearn.mock.calls.filter(([e, i]) => e === 'qs' && /_a\d+$/.test(i)).map(([, i]) => i);
  const words = Array.from({ length: 5 }, (_, i) => ({ id: `word_${i}`, word: `Word${i}`, image: `/images/word_${i}.webp`, level: 'beginner' }));
  beforeEach(() => { vi.clearAllMocks(); try { localStorage.clear(); } catch { /* none */ } });

  it('a map-started (audio) quiz sends qs map_a<n> at each first-try answer, whatever the result', async () => {
    const { result } = render();
    await act(async () => { await result.current.startQuiz(null, 'audio', words, 'map'); });
    act(() => { result.current.handleQuizAnswer(0, 'ok'); result.current.handleQuizAnswer(1, 'no'); result.current.handleQuizAnswer(2, 'skip'); });
    expect(qsAnswers()).toEqual(['map_a1', 'map_a2', 'map_a3']);
  });

  it('a letter-started (listen) quiz sends qs letter_a<n>; the answer number is capped at 10', async () => {
    const { result } = render();
    await act(async () => { await result.current.startQuiz(null, 'listen', words, 'letter'); });
    act(() => { result.current.handleQuizAnswer(0, 'ok'); result.current.handleQuizAnswer(9, 'ok'); result.current.handleQuizAnswer(14, 'no'); });
    expect(qsAnswers()).toEqual(['letter_a1', 'letter_a10', 'letter_a10']);
  });

  it('a retry keeps the map source; quizzes from any other source send no answer counter', async () => {
    const { result } = render();
    await act(async () => { await result.current.startQuiz(null, 'audio', words, 'map'); });
    await act(async () => { await result.current.startQuiz(null, 'audio', words); }); // loading-screen retry
    act(() => { result.current.handleQuizAnswer(0, 'ok'); });
    expect(qsAnswers()).toEqual(['map_a1']);
    for (const src of ['menu', 'ladder', 'topic', 'quick', 'mywords', 'missed']) {
      sendLearn.mockClear();
      await act(async () => { await result.current.startQuiz(null, 'listen', words, src); });
      act(() => { result.current.handleQuizAnswer(0, 'ok'); result.current.handleQuizAnswer(1, 'no'); });
      expect(qsAnswers()).toEqual([]);
    }
  });

  it('stores nothing new on the device', async () => {
    const keysBefore = Object.keys(localStorage).sort();
    const { result } = render();
    await act(async () => { await result.current.startQuiz(null, 'audio', words, 'map'); });
    act(() => { for (let i = 0; i < 5; i++) result.current.handleQuizAnswer(i, 'ok'); });
    expect(qsAnswers()).toHaveLength(5);
    expect(Object.keys(localStorage).sort()).toEqual(keysBefore);
  });
});

describe('learnBeacon skips owner devices and automation for the qs counter', () => {
  let beacon;
  const wd = Object.getOwnPropertyDescriptor(navigator, 'webdriver');
  beforeEach(() => { beacon = vi.fn(() => true); navigator.sendBeacon = beacon; localStorage.clear(); });
  afterEach(() => { if (wd) Object.defineProperty(navigator, 'webdriver', wd); else delete navigator.webdriver; delete navigator.sendBeacon; localStorage.clear(); });

  it('sends for a real visitor, not for a cde_internal device or a webdriver', async () => {
    const real = await vi.importActual('../utils/learnBeacon');
    real.sendLearn('qs', 'map_a1');
    expect(beacon).toHaveBeenCalledTimes(1);
    expect(JSON.parse(beacon.mock.calls[0][1])).toEqual({ batch: [{ e: 'qs', i: 'map_a1' }], l: 'en' });
    beacon.mockClear();
    localStorage.setItem('cde_internal', '1');
    real.sendLearn('qs', 'map_a1');
    localStorage.removeItem('cde_internal');
    Object.defineProperty(navigator, 'webdriver', { configurable: true, get: () => true });
    real.sendLearn('qs', 'letter_a2');
    expect(beacon).not.toHaveBeenCalled();
  });
});
