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
});
