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
/** Wait for the element (screens load lazily), then tap it. */
const tap = async (find) => { await until(find); await click(find()); };
const saved = (id = 'p1') => JSON.parse(localStorage.getItem(KEY + id));
const player = (id, over = {}) => ({ id, name: `Kid ${id}`, avatar: '🦊', canRead: true, createdAt: '2026-12-01T00:00:00Z', ...over });
const card = (over = {}) => ({ lastSeen: Date.now() - 3 * DAY, interval: 1, correct: 1, wrong: 0, ...over });

function seed(stats = {}, players = [player('p1')]) {
  localStorage.setItem('childrendoenglish-players', JSON.stringify({ schemaVersion: 2, activePlayerId: 'p1', players }));
  localStorage.setItem(KEY + 'p1', JSON.stringify({
    totalQuizzes: 5, bestScores: {}, badges: [], unlockedLevels: ['beginner'], wordProgress: { cat: card() }, wordMap: { cat: { s: 1, d: '2026-12-01' } },
    dailyGoal: { date: null, wordsReviewed: 0 }, hasSeenOnboarding: true, uiLanguage: 'en', quizHistory: [], ...stats,
  }));
}

/** Load the page fresh (a new module graph = a new page load). */
async function boot(url = '/app', { state = null } = {}) {
  cleanup();
  (await import('../utils/appHistory')).dropStep(); // the last page load's unfinished step, before its module is dropped
  document.documentElement.removeAttribute('data-view');
  vi.resetModules();
  vi.clearAllMocks(); // beacons() = this page load only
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
afterEach(() => { cleanup(); });

describe('the short review and Today save what was answered', () => {
  it('the last word of a Daily Review is saved (a one-word review is not lost)', async () => {
    seed();
    await boot('/app?review=1');
    await until(() => view() === 'dailyReview' && $('[data-option="cat"]'));
    await tap(() => $('[data-option="cat"]'));
    await until(() => button(/Back to Menu/i) && !$('[data-option="cat"]'));
    expect(saved().wordProgress.cat).toMatchObject({ correct: 2, interval: 3 });
  });

  const DUE = { cat: card(), dog: card(), fish: card() };
  const answerReview = async () => {
    // any option: right or wrong, the asked word is the one whose count moves
    const before = saved().wordProgress;
    await tap(() => $('[data-option]'));
    const moved = Object.keys(DUE).filter((id) => JSON.stringify(saved().wordProgress[id]) !== JSON.stringify(before[id]));
    return moved;
  };

  it('leaving a Daily Review early keeps the answers given; no goal or streak for an unfinished run', async () => {
    seed({ wordProgress: DUE });
    await boot('/app?review=1');
    await until(() => $('[data-option]'));
    expect(await answerReview()).toHaveLength(1);
    await tap(() => button(/Back to menu/i));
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
      await tap(() => $('[data-option]'));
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
    await tap(() => $('[data-testid="today-card"]'));
    await until(() => $('[data-testid="today-run"]'));
    const probe = $('[data-testid="today-run"]').dataset.probe;
    await tap(() => $('[data-word]'));
    expect($('[data-testid="today-run"]').dataset.probe).toBe(probe);
    const answers = (s) => Object.values(s.wordProgress).reduce((n, c) => n + c.correct + c.wrong, 0);
    expect(answers(saved())).toBe(2);
    await tap(() => button(/Back to menu/i));
    await until(() => view() === 'menu');
    expect(answers(saved())).toBe(2);
    expect(saved().dailyGoal.wordsReviewed).toBe(0);
  });
});

const back = async () => { await act(async () => { window.history.back(); await new Promise((r) => { setTimeout(r, 60); }); }); };
const forward = async () => { await act(async () => { window.history.forward(); await new Promise((r) => { setTimeout(r, 60); }); }); };
const inQuiz = () => /Quiz$/.test(view()) && $('.grid.grid-cols-2 button:not([disabled])');
const answersIn = (s) => Object.values(s.wordProgress).reduce((n, c) => n + c.correct + c.wrong, 0);

describe('browser Back in a run', () => {
  it('a new child: Back in the first quiz lands on the menu with the answers saved, not on Create player', async () => {
    await boot('/');
    await tap(() => $('[data-testid="landing-start"]') || button(/start|play/i));
    await until(() => view() === 'playerCreate');
    await tap(() => button(/Start playing/i));
    await until(() => view() === 'menu');
    await tap(() => $('[data-m1="continue"]'));
    await until(inQuiz);
    await tap(() => $('.grid.grid-cols-2 button'));
    await back();
    expect(view()).toBe('menu');
    const id = JSON.parse(localStorage.getItem('childrendoenglish-players')).activePlayerId;
    expect(answersIn(saved(id))).toBe(1);
    expect(saved(id).totalQuizzes).toBe(0); // a quit, not a finished quiz
    const sent = await beacons();
    expect(sent.filter((x) => /^quiz_(quit|done):/.test(x))).toHaveLength(1);
    expect(sent.some((x) => x.startsWith('quiz_quit:'))).toBe(true);
    expect(sent).toContain('qs:new-ladder_quit');
    // Forward can't reopen the quiz that ended
    await forward(); await wait(60);
    expect(view()).toBe('menu');
  });

  it('no extra Back press after a quiz ends: after quiz → result → menu, one Back leaves the menu', async () => {
    seed();
    window.history.replaceState(null, '', '/badges'); // the page before the app, for the check at the end
    window.history.pushState(null, '', '/app');
    await boot('/app');
    await tap(() => $('[data-topic]'));
    await until(inQuiz);
    await tap(() => button(/Quit quiz/i));
    await tap(() => button(/End Quiz/i));
    await until(() => view() === 'finished');
    await tap(() => button(/Back to Menu/i));
    await until(() => view() === 'menu');
    await wait(80);
    await back();
    await until(() => view() === 'badges'); // the step lands late on a slow machine (CI 12-22)
  });

  it('Back on the loading screen cancels the quiz; Back on the result screen goes to the menu', async () => {
    seed();
    await boot('/app');
    const { preloadImages } = await import('../utils/images');
    let open;
    preloadImages.mockImplementationOnce(() => new Promise((r) => { open = () => r({ missing: [] }); }));
    await tap(() => $('[data-topic]'));
    await until(() => open);
    expect(view()).toBe('loading');
    await back();
    await act(async () => { open(); });
    await wait(60);
    expect(view()).toBe('menu');
    await tap(() => $('[data-topic]'));
    await until(inQuiz);
    await tap(() => button(/Quit quiz/i));
    await tap(() => button(/End Quiz/i));
    await back();
    expect(view()).toBe('menu');
  });

  it('screens with their own URL keep their Back, and a quiz opened from one returns to it', async () => {
    seed();
    await boot('/app');
    await tap(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Letter by Letter')));
    await until(() => view() === 'letterPath');
    expect(window.location.pathname).toBe('/letters');
    await back();
    expect(view()).toBe('menu');
    expect(window.location.pathname).toBe('/app');
  });

  it('a reload inside a quiz opens the menu with no copy of it below', async () => {
    seed();
    await boot('/app', { state: { gameState: 'menu', trail: [] } });
    window.history.pushState({ gameState: 'audioQuiz', trail: ['menu'] }, '');
    const { default: App } = await import('../App');
    cleanup();
    render(<App />);
    await wait(150);
    expect(view()).toBe('menu');
    expect(window.history.state).toMatchObject({ gameState: 'menu', trail: [] });
  });

  it('#words and #quiz links still open; Back does not open the link again', async () => {
    seed();
    await boot('/app#words/cat,dog,fish,bird');
    await until(() => view() === 'personalList');
    await until(() => /cat/.test($('main').textContent) && button(/quiz/i));
    expect(window.location.hash).toBe('');
    await boot('/app#quiz/image/cat,dog,fish,bird');
    await until(() => view() === 'imageQuiz' && inQuiz());
    expect((await beacons()).filter((x) => x === 'qs:shared_start')).toHaveLength(1);
    await back();
    await wait(200);
    expect(view()).toBe('menu');
  });
});

describe('resetting and deleting a player', () => {
  it('a reset clears the progress and keeps the interface language', async () => {
    const { resetPlayerProgress, loadStats } = await import('../utils/storage');
    seed({ uiLanguage: 'he' });
    resetPlayerProgress('p1');
    expect(saved()).toMatchObject({ uiLanguage: 'he', totalQuizzes: 0, wordProgress: {} });
    expect(loadStats('p1').uiLanguage).toBe('he');
  });

  // The Delete button is off for an only player today, so this one runs on the hook.
  it('deleting the only player leaves none of their answers behind (record, backup, game answers, this tab)', async () => {
    const [{ renderHook }, { default: usePlayerManagement }] = await Promise.all([
      import('@testing-library/react'), import('../hooks/usePlayerManagement'),
    ]);
    seed({ totalQuizzes: 9, uiLanguage: 'he' });
    localStorage.setItem('childrendoenglish-stats', localStorage.getItem(KEY + 'p1')); // a migrated family's backup
    localStorage.setItem('childrendoenglish-word-inbox', JSON.stringify([{ w: 'dog', ok: 1, t: Date.now(), s: 'g', p: 'p1' }]));
    let stats = saved();
    const setStats = (u) => { stats = typeof u === 'function' ? u(stats) : u; };
    const navigate = vi.fn();
    const { result } = renderHook(() => usePlayerManagement({ navigate, setStats }));
    act(() => { result.current.handleDeletePlayer('p1'); });
    expect(navigate).toHaveBeenCalledWith('playerCreate');
    expect(stats).toMatchObject({ totalQuizzes: 0, wordProgress: {}, uiLanguage: 'he' });
    expect([KEY + 'p1', 'childrendoenglish-word-inbox', 'childrendoenglish-stats'].map((k) => localStorage.getItem(k))).toEqual([null, null, null]);
  });
});

describe('a step is named as the step that opens', () => {
  it('the Next button after a newcomer\'s first quiz names Flashcards, the step it opens', async () => {
    seed({ totalQuizzes: 0, wordProgress: {}, wordMap: {} }, [player('p1', { createdAt: new Date().toISOString() })]);
    await boot('/app');
    const { WORDS } = await import('../data/words');
    await tap(() => $('[data-m1="continue"]'));
    for (let q = 0; q < 5; q++) {
      const shown = () => $('[data-quiz-prompt] h2')?.textContent;
      await until(() => inQuiz() && shown());
      const word = shown();
      const asked = WORDS.find((w) => w.word === word);
      const file = `/${asked.imageUrl.split('/').pop()}`;
      await tap(() => [...document.querySelectorAll('.grid.grid-cols-2 button')].find((b) => b.querySelector('img')?.src.includes(file)));
      await until(() => view() === 'finished' || shown() !== word);
    }
    await until(() => $('[data-kdm-primary]'));
    const next = $('[data-kdm-primary]');
    expect(next.textContent).toContain('Flashcards');
    await click(next);
    await until(() => view() !== 'finished');
    expect(view()).toBe('flashcards');
    // the quiz done before the flashcards is remembered after a reload: the cards lead on to the word quiz, not to it again
    expect(saved().early).toEqual({ batch: 0, keys: ['aud'] });
    await boot('/app');
    await tap(() => $('[data-testid="next-card"]') || $('[data-m1="continue"]'));
    await until(() => view() === 'flashcards' && $('.flashcard-inner'));
    const cards = +$('[role="progressbar"]').getAttribute('aria-valuemax');
    for (let i = 0; i < cards; i++) {
      await click($('.flashcard-inner'));
      await tap(() => button(/Know it/i));
      await wait(450);
    }
    await tap(() => $('[data-kdm-primary]'));
    await until(() => /Quiz$/.test(view()));
    expect(view()).toBe('wordQuiz');
  }, 60000);

  it('the home card shows its step in Hebrew once the strings load, and names the quiz a newcomer starts with', async () => {
    seed({ uiLanguage: 'he' });
    await boot('/app');
    await until(() => /כרטיסיות/.test($('[data-testid="next-card"]').textContent));
    expect($('[data-testid="next-card"]').textContent).not.toMatch(/Flashcards/);
    seed({ totalQuizzes: 0, wordProgress: {}, wordMap: {} });
    await boot('/app');
    expect($('[data-testid="next-card"]').textContent).toContain('Listen & Pick');
    await click($('[data-testid="next-card"]'));
    await until(() => view() === 'audioQuiz');
  });
});

describe('a failed quiz teaches a new child before the retry (12-22)', () => {
  /** Play the quiz on screen to its end, always tapping a wrong picture first. */
  const failQuiz = async () => {
    const { WORDS } = await import('../data/words');
    const shown = () => $('[data-quiz-prompt] h2, [data-testid="audio-word"]')?.textContent;
    const missed = new Set();
    for (const end = Date.now() + 40000; Date.now() < end && view() !== 'finished';) {
      if (!inQuiz()) { await wait(50); continue; }
      const file = `/${WORDS.find((w) => w.word === shown())?.imageUrl.split('/').pop()}`;
      const wrong = [...document.querySelectorAll('.grid.grid-cols-2 button:not([disabled])')].find((b) => !b.querySelector('img')?.src.includes(file));
      if (wrong) { missed.add(shown()); await click(wrong); }
      await wait(50);
    }
    await until(() => view() === 'finished' && $('[data-kdm-primary]'), 12000);
    return missed;
  };

  it('first quiz failed → cards of the missed words → the same quiz', async () => {
    seed({ totalQuizzes: 0, wordProgress: {}, wordMap: {} }, [player('p1', { createdAt: new Date().toISOString() })]);
    await boot('/app');
    await tap(() => $('[data-m1="continue"]'));
    const missed = await failQuiz();
    expect(missed.size).toBeGreaterThan(1);
    expect($('[data-kdm-primary]').textContent).toBe('Learn the missed words, then try again');
    expect(button(/Again — same words/)).toBeTruthy(); // still there, under More choices
    await click($('[data-kdm-primary]'));
    await until(() => view() === 'flashcards' && $('.flashcard-inner'));
    const cards = +$('[role="progressbar"]').getAttribute('aria-valuemax');
    expect(cards).toBe(missed.size); // only the missed words
    for (let i = 0; i < cards; i++) {
      await click($('.flashcard-inner'));
      await tap(() => button(/Know it/i));
      await wait(450);
    }
    await until(() => $('[data-kdm-primary]'));
    expect(saved().totalQuizzes).toBe(1);
    await click($('[data-kdm-primary]'));
    await until(() => /Quiz$/.test(view()));
    expect(missed.has($('[data-quiz-prompt] h2, [data-testid="audio-word"]')?.textContent || [...missed][0])).toBe(true);
    // the ladder's own cards step shows the whole set again, not the missed words
    await back();
    expect(view()).not.toBe('flashcards');
  }, 70000);

  it('a child who has passed a quiz before gets the plain retry', async () => {
    seed({ quizHistory: [{ date: '2026-12-01T00:00:00Z', mode: 'image', level: null, score: 7, total: 10 }] });
    await boot('/app#quiz/image/cat,dog,fish,bird,cow');
    await until(() => /Quiz$/.test(view()));
    for (const end = Date.now() + 40000; Date.now() < end && view() !== 'finished';) {
      const bad = [...document.querySelectorAll('[data-word]:not([disabled])')].find((b) => !$('[data-quiz-prompt] img')?.src.includes(`/${b.getAttribute('data-word')}.`));
      if (bad) await click(bad);
      await wait(50);
    }
    await until(() => $('[data-kdm-primary]'), 12000);
    expect($('[data-kdm-primary]').textContent).toBe('Again — same words');
    expect(button(/Learn the missed words/)).toBeFalsy();
  }, 70000);
});

describe('Next quiz / Play again', () => {
  const quitAndPlayAgain = async () => {
    await tap(() => button(/Quit quiz/i));
    await tap(() => button(/End Quiz/i));
    await until(() => view() === 'finished');
    await tap(() => $('[data-kdm-primary]'));
    await until(() => view() !== 'finished' && view() !== 'loading');
  };
  const MISSED = Object.fromEntries(['cat', 'dog', 'fish', 'bird'].map((id) => [id, card({ correct: 0, wrong: 1, lastSeen: Date.now() - DAY })]));

  it.each([
    ['a topic from the word map', '/app', {}, () => $('[data-topic]')],
    ['the missed-words card', '/app', { wordProgress: MISSED }, () => $('[data-testid="next-card"] button')],
    ['a shared #quiz link', '/app#quiz/image/cat,dog,fish,bird', {}, null],
    ['a topic page link', '/app?topic=food', {}, null],
    ['the practice ladder', '/app', { cycle: { batch: 0, stage: 1, v: 2, ord: 'mix' } }, () => $('[data-testid="next-card"]')],
  ])('after %s opens another quiz, not the menu', async (_name, url, stats, open) => {
    seed(stats);
    await boot(url);
    if (open) await tap(open);
    await until(inQuiz);
    await quitAndPlayAgain();
    expect(view()).toMatch(/Quiz$/);
  });
});

describe('a second tab', () => {
  // another tab saved the player: its version in storage, then the storage event this tab gets
  const otherTab = async (change, { event = true } = {}) => {
    const next = change(saved());
    localStorage.setItem(KEY + 'p1', JSON.stringify(next));
    if (event) await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: KEY + 'p1' })); });
  };
  const addDog = (s) => ({ ...s, totalQuizzes: 9, wordProgress: { ...s.wordProgress, dog: { lastSeen: Date.now(), interval: 3, correct: 1, wrong: 0 } } });

  it("an idle tab shows the other tab's progress and does not overwrite it", async () => {
    seed();
    await boot('/app');
    await otherTab(addDog);
    expect($('[data-testid="words-learned"]').textContent).toMatch(/2 words/);
    await click(button(/dark mode/i)); // any re-render
    await tap(() => [...document.querySelectorAll('button')].find((b) => /^Flashcards/.test(b.textContent)));
    await tap(() => button(/Show the word/i));
    await tap(() => button(/Know it/i));
    expect(saved().totalQuizzes).toBe(9);
    expect(saved().wordProgress.dog).toBeTruthy();
  });

  it("a quiz running here keeps its screen, and its save goes on top of the other tab's newer answers", async () => {
    seed();
    await boot('/app');
    await tap(() => $('[data-topic]'));
    await until(inQuiz);
    await click($('.grid.grid-cols-2 button'));
    await otherTab(addDog, { event: false }); // even with no event (a sleeping tab)
    expect(view()).toMatch(/Quiz$/);
    const mine = answersIn(saved());
    await back();
    expect(saved().totalQuizzes).toBe(9);
    expect(saved().wordProgress.dog).toBeTruthy();
    expect(answersIn(saved())).toBe(mine + 1);
  });

  it('a tab playing as another child never writes into this child, and becoming visible refreshes', async () => {
    seed({}, [player('p1'), player('p2')]);
    localStorage.setItem('childrendoenglish-last-active', String(Date.now()));
    await boot('/app');
    // the other tab switches the stored active player to p2, then this tab renames p1
    const reg = JSON.parse(localStorage.getItem('childrendoenglish-players'));
    localStorage.setItem('childrendoenglish-players', JSON.stringify({ ...reg, activePlayerId: 'p2' }));
    localStorage.setItem(KEY + 'p2', JSON.stringify({ totalQuizzes: 42, wordProgress: {}, badges: [], hasSeenOnboarding: true }));
    await otherTab(addDog, { event: false });
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
    expect($('[data-testid="words-learned"]').textContent).toMatch(/2 words/);
    await tap(() => $('[data-topic]'));
    await until(inQuiz);
    await click($('.grid.grid-cols-2 button'));
    await back();
    expect(saved('p2').totalQuizzes).toBe(42);
    expect(saved('p2').wordProgress).toEqual({});
  });
});

describe('a practice set that is not the batch survives leaving the page', () => {
  const STARTER = 'מילים שאתם כבר מכירים!';
  const cont = () => $('[data-testid="next-card"]') || $('[data-m1="continue"]');
  // same sitting: the first-visit home, with the Continue card
  const kid = () => [player('p1', { createdAt: new Date().toISOString() })];
  const openMap = async () => {
    await tap(cont);
    await tap(() => $('[data-testid="ladder-strip"]'));
    await until(() => view() === 'ladder');
  };
  const quietNav = () => vi.spyOn(console, 'error').mockImplementation(() => {}); // jsdom: no real page navigation

  it('Hebrew starter set: still the set after a first quiz and a reload, then after a game step', async () => {
    quietNav();
    seed({ totalQuizzes: 0, wordProgress: {}, wordMap: {}, uiLanguage: 'he' }, kid());
    await boot('/app');
    await until(() => cont()?.textContent.includes(STARTER));
    await tap(cont);
    await until(inQuiz);
    const words = saved().set.ids;
    expect(words).toContain('pizza');
    await click($('.grid.grid-cols-2 button'));
    await back();
    expect(answersIn(saved())).toBe(1);

    await boot('/app');
    await until(() => cont()?.textContent.includes(STARTER));
    await openMap();
    expect($('main').textContent).toContain(STARTER);
    await tap(() => [...document.querySelectorAll('main button')].find((b) => /Word Zapper|זאפר/i.test(b.textContent)));
    expect(saved().set).toEqual({ src: 'starter', ids: words, done: ['zap'] });
    expect(await beacons()).toContain('cyc_stage:starter_zap');

    await boot('/app');
    await openMap();
    expect($('main').textContent).toContain(STARTER);
    expect(saved().set.done).toEqual(['zap']);
  });

  it('finishing the set reports cyc_done once and Continue goes back to the batch; a reset forgets the set', async () => {
    quietNav();
    const { stepsFor, savedSet } = await import('../utils/learningCycle');
    const set = { src: 'surprise', ids: ['cat', 'dog', 'apple', 'bus', 'sun', 'milk'], done: [] };
    set.done = stepsFor(true, savedSet({ set }).words).map((s) => s.key).filter((k) => k !== 'zap');
    seed({ set }, kid());
    await boot('/app');
    await until(() => cont()?.textContent.includes('Surprise me'));
    await tap(cont); // the one step left is the game
    await wait(60);
    expect(saved().set.done).toContain('zap');
    expect((await beacons()).filter((x) => x.startsWith('cyc_done:'))).toEqual(['cyc_done:adhoc']);
    await boot('/app');
    await until(() => cont()?.textContent.includes('Word batch 1'));
    await tap(cont);
    await wait(60);
    expect(saved().set).toBeUndefined();

    seed({ set }, kid());
    const { resetPlayerProgress } = await import('../utils/storage');
    resetPlayerProgress('p1');
    expect(saved().set).toBeUndefined();
  });

  it('a record with no set, or with a broken one, opens the batch', async () => {
    for (const set of [undefined, null, { src: 'starter' }, { src: 'nope', ids: ['cat', 'dog', 'sun', 'bus'] }, { src: 'surprise', ids: ['gone1', 'cat'] }]) {
      seed({ set }, kid());
      await boot('/app');
      expect(cont().textContent).toContain('Word batch 1');
    }
  });
});

// Records saved on the 11-step ladder and under the older word rule, opened by the whole app.
describe('progress from the older version', () => {
  const OLD = { cycle: { batch: 3, stage: 8 }, wordProgress: { cat: card({ interval: 14 }), dog: card({ interval: 3 }) }, wordMap: { cat: { s: 2, d: '2026-12-01' }, dog: { s: 2, d: '2026-12-02' } } };

  it('the home card opens the last step of the same set, finishing it opens the next set, and it is saved', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {}); // jsdom: no real page navigation
    seed(OLD);
    await boot('/app');
    await until(() => /Step 5 of 5: Word Zapper/.test($('[data-testid="next-card"]')?.textContent));
    expect($('[data-testid="next-card"]').textContent).toContain('4'); // word batch 4
    expect($('[data-topic="animals"]').getAttribute('aria-label')).toMatch(/: 2 /); // both ● still there
    await until(() => saved().cycle.v === 2 && saved().wpV === 2);
    expect(saved().cycle).toEqual({ batch: 3, stage: 4, v: 2 });
    await click($('[data-testid="next-card"] button') || $('[data-testid="next-card"]'));
    await until(() => saved().cycle.batch === 4);
    expect(saved().cycle).toMatchObject({ batch: 4, stage: 0, v: 2 });
    expect((await beacons()).filter((x) => /^(cyc_|hn:|cyd|kn|wkn|ns)/.test(x))).toEqual(expect.arrayContaining(['hn:see_path', 'hn:next_path', 'cyc_stage:b3_zap', 'cyc_done:b3']));
    expect((await beacons()).filter((x) => /~|^(cyd|knd|kna|wkn|nsd|nsf):/.test(x))).toEqual([]);
  });

  it('a second child on the device, picked later, gets their own place moved too', async () => {
    seed(OLD, [player('p1'), player('p2', { canRead: false })]);
    localStorage.setItem(KEY + 'p2', JSON.stringify({ totalQuizzes: 3, badges: ['x'], hasSeenOnboarding: true, uiLanguage: 'en', wordProgress: { sun: card({ interval: 30 }) }, cycle: { batch: 1, stage: 2 } }));
    await boot('/app');
    await tap(() => button(/Kid p2/));
    await until(() => view() === 'menu' && saved('p2').cycle.v === 2);
    expect(saved('p2')).toMatchObject({ cycle: { batch: 1, stage: 2, v: 2 }, badges: ['x'], totalQuizzes: 3, wpV: 2 });
    expect(saved('p2').wordProgress.sun.known).toBe(true);
    expect($('[data-testid="next-card"]').textContent).toMatch(/Step 3 of 4/);
  });
});
