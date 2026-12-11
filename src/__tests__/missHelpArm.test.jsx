/* Miss help split by device (src/utils/visitorArm.js, salt 'misshelp', 12-06; re-land of d29b5301 on main).
 * arm 1 = the miss card (missHelp.test.jsx); arm 0 / uncounted = main: main's L1 gloss line, no card, main's timing.
 * Control parity: MAIN_TRACKER below is main's createL1Tracker as of 3f07eb3e (with its pending-list helpers), copied
 * verbatim; the branch's tracker must return the same hints, push the same `events` and leave the same cde_l1h_pending
 * over a random multi-quiz sequence, in EVERY arm (the split's read lives in `read` / `funnel` beside them). An
 * uncounted device must write nothing else to storage and send nothing else. The read (arm 0 and 1): every miss joins
 * cde_mh_pending; its first try in a LATER quiz = l1n_ok / l1n_no @ <word>~a; mhd @ miss / next ~a once per device.
 * These tests fail on origin/main (no MissHelp, no read / funnel). */
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../utils/sound', () => ({
  playSound: vi.fn(),
  whenWordAudioDone: (_ms, cb) => cb(), stopWordAudio: vi.fn(),
  speakWord: vi.fn(),
  isTTSAvailable: () => true,
  isSlowAudio: () => false,
  setSlowAudio: vi.fn(),
  initTTS: vi.fn(),
}));
vi.mock('../utils/haptic', () => ({ haptic: vi.fn() }));
vi.mock('../utils/analytics', () => ({ analytics: { quizAnswer: vi.fn() } }));
vi.mock('../utils/learnBeacon', () => ({ sendLearnBatch: vi.fn(), sendLearn: vi.fn() }));

import { sendLearnBatch } from '../utils/learnBeacon';
import { createL1Tracker, loadPending, MH_PENDING_KEY, HINT_EXTRA_MS } from '../utils/l1Hint';
import { gloss } from '../utils/i18n';
import { setArmForTests, fnKey } from '../utils/visitorArm';
import { MISS_PAUSE_MS } from '../hooks/useQuizState';
import ImageQuiz from '../components/ImageQuiz';
import TodayRun from '../components/TodayRun';
import MissHelp from '../components/MissHelp';
import L1Hint from '../components/L1Hint';
import { WORDS } from '../data/words';

const classroom = WORDS.find((w) => w.id === 'classroom');
const others = WORDS.filter((w) => w.id !== 'classroom' && w.hebrewTranslation).slice(0, 8);
const words = [classroom, ...others].map((w) => ({ ...w, _distractors: others.filter((d) => d.id !== w.id).slice(0, 3) }));
const wrongOption = words[0]._distractors[0];
const calls = () => sendLearnBatch.mock.calls.map((c) => c[0]);

// ---- main's tracker (src/utils/l1Hint.js at 3f07eb3e), verbatim ----
const MAIN = (() => {
  const HINT_LANGS = ['he', 'es'];
  const PENDING_KEY = 'cde_l1h_pending';
  const PENDING_MAX = 200;
  function isRepeatMiss(pastWrong, inQuizMissesBefore) {
    return (Number(pastWrong) || 0) + (Number(inQuizMissesBefore) || 0) >= 1;
  }
  function l1HintFor(word, lang) {
    if (!word || !HINT_LANGS.includes(lang)) return null;
    const g = gloss(word, lang);
    return g ? { word: word.word, gloss: g } : null;
  }
  function loadPending() {
    try {
      const arr = JSON.parse(localStorage.getItem(PENDING_KEY) || '[]');
      return new Set(Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : []);
    } catch { return new Set(); }
  }
  function savePending(set) {
    try { localStorage.setItem(PENDING_KEY, JSON.stringify([...set].slice(-PENDING_MAX))); } catch { /* storage unavailable */ }
  }
  function markPending(id) {
    const s = loadPending();
    s.delete(id); // re-add at the end so the cap drops the oldest
    s.add(id);
    savePending(s);
  }
  function clearPending(id) {
    const s = loadPending();
    if (s.delete(id)) savePending(s);
  }
  function createL1Tracker(wordProgress, lang) {
    const past = wordProgress || {};
    const pending = loadPending();
    const misses = {};
    const events = [];
    return {
      events,
      onResult(word, correct, { firstTry = true } = {}) {
        if (!word) return null;
        const id = String(word.id);
        if (firstTry && pending.has(id)) {
          pending.delete(id);
          clearPending(id);
          events.push({ e: correct ? 'l1n_ok' : 'l1n_no', i: id });
        }
        if (correct) return null;
        const before = misses[id] || 0;
        misses[id] = before + 1;
        if (!isRepeatMiss(past[id]?.wrong, before)) return null;
        markPending(id);
        const hint = l1HintFor(word, lang);
        if (hint) events.push({ e: 'l1h', i: id });
        return hint;
      },
    };
  }
  return { createL1Tracker };
})();

// A seeded sequence of quizzes: each a new tracker (random lang, surface, past misses), random answers / re-asks.
function sequence(seed) {
  let s = seed;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const pool = [classroom, ...others.slice(0, 5)];
  const quizzes = [];
  for (let q = 0; q < 60; q++) {
    const wp = Object.fromEntries(pool.filter(() => rnd() < 0.3).map((w) => [w.id, { wrong: pick([0, 1, 2]), correct: pick([0, 3]) }]));
    const steps = Array.from({ length: 4 + Math.floor(rnd() * 10) }, () => ({ w: pick(pool), ok: rnd() < 0.6, firstTry: rnd() < 0.8 }));
    quizzes.push({ wp, lang: pick(['he', 'es', 'en']), surface: pick(['image', 'word', 'audio', 'listen', 'review', 'today', null]), steps });
  }
  return quizzes;
}
function run(make, quizzes) {
  const out = [];
  for (const q of quizzes) {
    const tr = make(q);
    const hints = q.steps.map((st) => tr.onResult(st.w, st.ok, { firstTry: st.firstTry }));
    out.push(JSON.stringify({ hints, events: tr.events, pending: localStorage.getItem('cde_l1h_pending') }));
  }
  return out;
}

// The split ships dark (MISSHELP_ARM_ON false, src/__tests__/missHelpFlag.test.jsx); these tests turn it ON with the
// DEV-only test override.
beforeEach(() => { window.__cdeArmOn = { misshelp: true }; localStorage.clear(); vi.clearAllMocks(); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); setArmForTests(); delete window.__cdeArmOn; });

describe('control parity: main\'s hint, events and list, byte for byte', () => {
  for (const arm of [0, null, 1]) {
    it(`arm ${arm}: 60 random quizzes give main's hints, events and cde_l1h_pending`, () => {
      for (const seed of [7, 11, 2026]) {
        const quizzes = sequence(seed);
        localStorage.clear();
        const main = run((q) => MAIN.createL1Tracker(q.wp, q.lang), quizzes);
        localStorage.clear();
        const branch = run((q) => createL1Tracker(q.wp, q.lang, q.surface, { arm }), quizzes);
        expect(branch).toEqual(main);
        const keys = Array.from({ length: localStorage.length }, (_, k) => localStorage.key(k)).sort();
        if (arm === null) expect(keys).toEqual(['cde_l1h_pending']); // uncounted: nothing but main's list
        else expect(keys).toEqual(['cde_l1h_pending', MH_PENDING_KEY, fnKey('misshelp')].sort());
      }
    });
  }

  it('an uncounted tracker has no read and no funnel', () => {
    const t = createL1Tracker({ classroom: { wrong: 1 } }, 'he', 'image', { arm: null });
    t.onResult(classroom, false);
    t.onResult(classroom, true, { firstTry: false });
    expect([...t.read, ...t.funnel]).toEqual([]);
  });

  for (const arm of [0, null]) {
    it(`arm ${arm}: <MissHelp> renders main's <L1Hint> markup exactly`, () => {
      setArmForTests('misshelp', arm);
      for (const [hint, lang] of [[{ word: 'classroom', gloss: 'כיתה' }, 'he'], [{ word: 'classroom', gloss: 'salón de clases' }, 'es'], [null, 'he']]) {
        const a = render(<L1Hint hint={hint} lang={lang} />);
        const main = a.container.innerHTML;
        a.unmount();
        const b = render(<MissHelp word={classroom} hint={hint} lang={lang} />);
        expect(b.container.innerHTML).toBe(main);
        b.unmount();
      }
    });
  }
});

for (const arm of [0, null]) {
  describe(`arm ${arm}: main's quiz (no card; main's gloss and timing)`, () => {
    beforeEach(() => setArmForTests('misshelp', arm));

    it('en, a first miss: no card, no gloss, the next question after main\'s miss beat', () => {
      render(<ImageQuiz words={words} lang="en" wordProgress={{}} soundEnabled onToggleSound={vi.fn()} onComplete={vi.fn()} onQuit={vi.fn()} />);
      const q1 = document.querySelector('[data-quiz-prompt] img')?.getAttribute('src');
      fireEvent.click(screen.getByRole('button', { name: wrongOption.word }));
      expect(screen.queryByTestId('miss-help')).toBeNull();
      expect(screen.queryByTestId('l1-hint')).toBeNull();
      act(() => { vi.advanceTimersByTime(MISS_PAUSE_MS); });
      expect(document.querySelector('[data-quiz-prompt] img')?.getAttribute('src')).not.toBe(q1);
    });

    it('he, a repeat miss: main\'s gloss line (no card), held for main\'s extra reading time', () => {
      render(<ImageQuiz words={words} lang="he" wordProgress={{ classroom: { wrong: 2, correct: 0 } }} soundEnabled onToggleSound={vi.fn()} onComplete={vi.fn()} onQuit={vi.fn()} />);
      fireEvent.click(screen.getByRole('button', { name: wrongOption.word }));
      expect(screen.queryByTestId('miss-help')).toBeNull();
      const hint = screen.getByTestId('l1-hint');
      expect(hint.textContent).toBe('classroom = כיתה');
      expect(hint.className).toContain('mt-8'); // main's own standalone line
      act(() => { vi.advanceTimersByTime(MISS_PAUSE_MS); });
      expect(screen.queryByTestId('l1-hint')).not.toBeNull();
      act(() => { vi.advanceTimersByTime(HINT_EXTRA_MS); });
      expect(screen.queryByTestId('l1-hint')).toBeNull();
    });

    it('Today hear probe: the word line shows after a miss too (main)', () => {
      render(<TodayRun words={words.slice(0, 3)} stats={{ wordProgress: { classroom: { correct: 2, wrong: 1 } } }} lang="en" canRead onComplete={vi.fn()} onBack={vi.fn()} />);
      const wrongBtn = [...document.querySelectorAll('button[data-word]')].find((b) => b.dataset.word !== classroom.id);
      fireEvent.click(wrongBtn);
      expect(screen.queryByTestId('miss-help')).toBeNull();
      expect(screen.getAllByText('classroom', { exact: true })).toHaveLength(1);
    });
  });
}

describe('the read, counted devices (arm 0 and 1)', () => {
  for (const arm of [0, 1]) {
    it(`arm ${arm}: a FIRST miss joins the list; its first try in a LATER quiz = l1n~${arm}; mhd miss / next once per device`, () => {
      const a = createL1Tracker({}, 'en', 'image', { arm });
      expect(a.onResult(classroom, false)).toBeNull(); // a first miss: never a gloss
      expect(a.events).toEqual([]); // main's list: a first miss doesn't join it
      expect(a.read).toEqual(arm === 1 ? [{ e: 'mhs', i: 'image~1' }] : []);
      expect(a.funnel).toEqual([{ e: 'mhd', i: `miss~${arm}` }]);
      expect(loadPending(MH_PENDING_KEY).has('classroom')).toBe(true);
      expect(loadPending().has('classroom')).toBe(false);
      const b = createL1Tracker({ classroom: { wrong: 1 } }, 'he', 'word', { arm });
      b.onResult(classroom, true);
      b.onResult(others[0], false);
      expect(b.read.filter((x) => x.e.startsWith('l1n'))).toEqual([{ e: 'l1n_ok', i: `classroom~${arm}` }]);
      expect(b.events).toEqual([]); // main sent nothing for a word that was never a repeat miss
      expect(b.funnel).toEqual([{ e: 'mhd', i: `next~${arm}` }]); // the miss step was already counted
      expect(localStorage.getItem(fnKey('misshelp'))).toBe('miss,next');
      const c = createL1Tracker({}, 'en', 'word', { arm });
      c.onResult(others[0], false);
      expect(c.funnel).toEqual([]); // once per device
      expect(c.read.filter((x) => x.e.startsWith('l1n'))).toEqual([{ e: 'l1n_no', i: `${others[0].id}~${arm}` }]);
    });
  }

  it('a repeat miss sends main\'s plain l1n beside the split\'s ~a one', () => {
    const a = createL1Tracker({ classroom: { wrong: 1 } }, 'he', 'image', { arm: 0 });
    a.onResult(classroom, false);
    const b = createL1Tracker({}, 'he', 'image', { arm: 0 });
    b.onResult(classroom, false);
    expect(b.events).toEqual([{ e: 'l1n_no', i: 'classroom' }]);
    expect(b.read).toEqual([{ e: 'l1n_no', i: 'classroom~0' }]);
  });

  it('a re-ask is not the next encounter', () => {
    createL1Tracker({}, 'en', 'image', { arm: 1 }).onResult(classroom, false);
    const t = createL1Tracker({}, 'en', 'image', { arm: 1 });
    t.onResult(classroom, true, { firstTry: false });
    expect(t.read).toEqual([]);
    expect(loadPending(MH_PENDING_KEY).has('classroom')).toBe(true);
  });

  it('the quiz sends main\'s batch first, then the funnel, then the read (arm 0)', () => {
    setArmForTests('misshelp', 0);
    const { unmount } = render(<ImageQuiz words={words} lang="he" wordProgress={{ classroom: { wrong: 1 } }} soundEnabled onToggleSound={vi.fn()} onComplete={vi.fn()} onQuit={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: wrongOption.word }));
    expect(sendLearnBatch).not.toHaveBeenCalled();
    unmount();
    expect(calls()).toEqual([[{ e: 'l1h', i: 'classroom' }], [{ e: 'mhd', i: 'miss~0' }]]);
  });

  it('an uncounted device sends exactly main\'s batch', () => {
    setArmForTests('misshelp', null);
    const { unmount } = render(<ImageQuiz words={words} lang="he" wordProgress={{ classroom: { wrong: 1 } }} soundEnabled onToggleSound={vi.fn()} onComplete={vi.fn()} onQuit={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: wrongOption.word }));
    unmount();
    expect(calls()).toEqual([[{ e: 'l1h', i: 'classroom' }]]);
    expect(localStorage.getItem(fnKey('misshelp'))).toBeNull();
    expect(localStorage.getItem(MH_PENDING_KEY)).toBeNull();
  });
});
