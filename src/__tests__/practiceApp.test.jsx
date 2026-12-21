// App-level practice tests (review 12-22): the whole App in jsdom, the player's saved record read back from storage.
import { act, render, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('virtual:pwa-register/react', () => ({ useRegisterSW: () => ({ needRefresh: [false, () => {}], updateServiceWorker() {} }) }));
vi.mock('../utils/sound', async (orig) => ({
  ...(await orig()), speakWord: vi.fn(async () => true), playSound: vi.fn(), whenWordAudioDone: (_ms, cb) => cb(),
}));
vi.mock('../utils/images', async (orig) => ({ ...(await orig()), preloadImages: vi.fn(async (w) => ({ loaded: w, missing: [] })) }));
vi.mock('../utils/learnBeacon', () => ({ sendLearn: vi.fn(), sendLearnBatch: vi.fn() }));

vi.setConfig({ testTimeout: 30000 });

const DAY = 86400000;
const KEY = 'childrendoenglish-player-';
const wait = (ms) => act(() => new Promise((r) => { setTimeout(r, ms); }));
const until = async (ok, ms = 6000) => { for (let t = 0; t < ms; t += 50) { if (ok()) return; await wait(50); } expect(ok()).toBeTruthy(); };
const view = () => document.documentElement.getAttribute('data-view');
const $ = (sel) => document.querySelector(sel);
const button = (re) => [...document.querySelectorAll('button')].find((b) => re.test(b.textContent) || re.test(b.getAttribute('aria-label') || ''));
const click = async (el) => { expect(el).toBeTruthy(); await act(async () => { fireEvent.click(el); }); };
const saved = (id = 'p1') => JSON.parse(localStorage.getItem(KEY + id));
const player = (id, over = {}) => ({ id, name: `Kid ${id}`, avatar: '🦊', canRead: true, createdAt: '2026-12-01T00:00:00Z', ...over });
const card = (over = {}) => ({ lastSeen: Date.now() - 3 * DAY, interval: 1, correct: 1, wrong: 0, ...over });

function seed(stats = {}, players = [player('p1')]) {
  localStorage.setItem('childrendoenglish-players', JSON.stringify({ schemaVersion: 2, activePlayerId: 'p1', players }));
  localStorage.setItem(KEY + 'p1', JSON.stringify({
    totalQuizzes: 5, bestScores: {}, badges: [], unlockedLevels: ['beginner'], wordProgress: { cat: card() },
    dailyGoal: { date: null, wordsReviewed: 0 }, hasSeenOnboarding: true, uiLanguage: 'en', quizHistory: [], ...stats,
  }));
}

/** Load the page fresh (a new module graph = a new page load). arm = the ladder-next arm (0 control, 1 treatment). */
async function boot(url = '/app', { arm = 1, state = null } = {}) {
  cleanup();
  vi.resetModules();
  window.kitArm = Object.assign((salt) => (salt === 'ladder' ? arm : null), { stable: () => true });
  window.history.replaceState(state, '', url);
  const { default: App } = await import('../App');
  render(<App />);
  await wait(150);
}
const beacons = async () => {
  const { sendLearn, sendLearnBatch } = await import('../utils/learnBeacon');
  return [...sendLearn.mock.calls.map(([e, i]) => `${e}:${i}`), ...sendLearnBatch.mock.calls.flatMap(([b]) => b.map((x) => `${x.e}:${x.i}`))];
};

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
afterEach(() => { cleanup(); delete window.kitArm; });

describe('the short review and Today save what was answered', () => {
  it('the last word of a Daily Review is saved (a one-word review is not lost)', async () => {
    seed();
    await boot('/app?review=1');
    await until(() => view() === 'dailyReview' && $('[data-option="cat"]'));
    await click($('[data-option="cat"]'));
    await until(() => button(/Back to Menu/i) && !$('[data-option="cat"]'));
    expect(saved().wordProgress.cat).toMatchObject({ correct: 2, interval: 3 });
  });

  const DUE = { cat: card(), dog: card(), fish: card() };
  const answerReview = async () => {
    // any option: right or wrong, the asked word is the one whose count moves
    const before = saved().wordProgress;
    await click($('[data-option]'));
    const moved = Object.keys(DUE).filter((id) => JSON.stringify(saved().wordProgress[id]) !== JSON.stringify(before[id]));
    return moved;
  };

  it('leaving a Daily Review early keeps the answers given; no goal or streak for an unfinished run', async () => {
    seed({ wordProgress: DUE });
    await boot('/app?review=1');
    await until(() => $('[data-option]'));
    expect(await answerReview()).toHaveLength(1);
    await click(button(/Back to menu/i));
    await until(() => view() === 'menu');
    const total = Object.values(saved().wordProgress).reduce((n, c) => n + c.correct + c.wrong, 0);
    expect(total).toBe(4); // 3 seeded + the 1 answer
    expect(saved().dailyGoal.wordsReviewed).toBe(0);
    expect(saved().currentStreak || 0).toBe(0);
  });

  it('a finished review counts each word once, the goal and the streak once, and keeps a game answer folded in mid-run', async () => {
    seed({ wordProgress: DUE });
    await boot('/app?review=1');
    for (let k = 0; k < 3; k++) {
      await until(() => $('[data-option]:not([disabled])'));
      await click($('[data-option]'));
      if (k === 0) { // a game left open in another tab writes the inbox
        localStorage.setItem('childrendoenglish-word-inbox', JSON.stringify([{ w: 'sun', ok: 1, t: Date.now(), s: 'g', p: 'p1' }]));
        await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: 'childrendoenglish-word-inbox' })); });
        expect(saved().wordProgress.sun).toBeTruthy();
      }
      await until(() => !$('[data-option][disabled]'));
    }
    await until(() => button(/Back to Menu/i) && !$('[data-option]'));
    const { sun, ...rest } = saved().wordProgress;
    expect(sun).toMatchObject({ correct: 1 });
    expect(Object.values(rest).map((c) => c.correct + c.wrong)).toEqual([2, 2, 2]);
    expect(saved().dailyGoal.wordsReviewed).toBe(3);
    expect(saved().currentStreak).toBe(1);
  });

  it('leaving Today early keeps the answers given, and the question type stays the one the run started with', async () => {
    seed({ wordProgress: { cat: card({ correct: 1 }) } });
    await boot('/app');
    await click($('[data-testid="today-card"]'));
    await until(() => $('[data-testid="today-run"]'));
    const probe = $('[data-testid="today-run"]').dataset.probe;
    await click($('[data-word]'));
    expect($('[data-testid="today-run"]').dataset.probe).toBe(probe);
    const answers = (s) => Object.values(s.wordProgress).reduce((n, c) => n + c.correct + c.wrong, 0);
    expect(answers(saved())).toBe(2);
    await click(button(/Back to menu/i));
    await until(() => view() === 'menu');
    expect(answers(saved())).toBe(2);
    expect(saved().dailyGoal.wordsReviewed).toBe(0);
  });
});
