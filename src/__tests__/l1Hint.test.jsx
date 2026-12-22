/* First-language hint after a repeat miss (brief 11-21 #3b): 2nd-miss detection
 * in-quiz and across visits, the next-encounter read events, and the rendering
 * per UI language. */
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../utils/sound', () => ({
  playSound: vi.fn(),
  whenWordAudioDone: (_ms, cb) => cb(), stopWordAudio: vi.fn(),
  speakWord: vi.fn(),
  isTTSAvailable: () => true,
  initTTS: vi.fn(),
}));
vi.mock('../utils/haptic', () => ({ haptic: vi.fn() }));
vi.mock('../utils/analytics', () => ({ analytics: { quizAnswer: vi.fn() } }));
vi.mock('../utils/learnBeacon', () => ({ sendLearnBatch: vi.fn(), sendLearn: vi.fn() }));

import { MISS_PAUSE_MS } from '../hooks/useQuizState';
import { isRepeatMiss, l1HintFor, createL1Tracker, loadPending, markPending, HINT_EXTRA_MS } from '../utils/l1Hint';
import { loadLocale } from '../utils/i18n';
import { sendLearnBatch } from '../utils/learnBeacon';
import MissHelp from '../components/MissHelp';
import ImageQuiz from '../components/ImageQuiz';
import { WORDS } from '../data/words';

const classroom = WORDS.find((w) => w.id === 'classroom');

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

describe('isRepeatMiss', () => {
  it('is false for a first miss and true from the 2nd miss on', () => {
    expect(isRepeatMiss(0, 0)).toBe(false);
    expect(isRepeatMiss(undefined, undefined)).toBe(false);
    expect(isRepeatMiss(0, 1)).toBe(true); // missed earlier in this quiz
    expect(isRepeatMiss(1, 0)).toBe(true); // missed on an earlier visit
    expect(isRepeatMiss(3, 2)).toBe(true);
  });
});

describe('l1HintFor', () => {
  it('gives the Hebrew gloss under he, the Spanish gloss under es, nothing under en/ar', async () => {
    expect(l1HintFor(classroom, 'he')).toEqual({ word: 'classroom', gloss: 'כיתה' });
    await loadLocale('es');
    expect(l1HintFor(classroom, 'es')).toEqual({ word: 'classroom', gloss: 'salón de clases' });
    expect(l1HintFor(classroom, 'en')).toBeNull();
    expect(l1HintFor(classroom, 'ar')).toBeNull();
    expect(l1HintFor(null, 'he')).toBeNull();
  });
});

describe('createL1Tracker', () => {
  it('in-quiz: no hint on the first miss, the hint on the 2nd miss of the same word', () => {
    const tr = createL1Tracker({}, 'he');
    expect(tr.onResult(classroom, false)).toBeNull();
    expect(tr.onResult(classroom, false, { firstTry: false })).toEqual({ word: 'classroom', gloss: 'כיתה' });
    expect(tr.events).toEqual([{ e: 'l1h', i: 'classroom' }]);
  });

  it('a right answer in between does not reset the count; a different word has its own count', () => {
    const tr = createL1Tracker({}, 'he');
    const other = WORDS.find((w) => w.id !== 'classroom' && w.hebrewTranslation);
    tr.onResult(classroom, false);
    expect(tr.onResult(other, false)).toBeNull();
    expect(tr.onResult(classroom, true, { firstTry: false })).toBeNull();
    expect(tr.onResult(classroom, false, { firstTry: false })).not.toBeNull();
  });

  it('across visits: a word missed on an earlier visit gets the hint on its first miss now', () => {
    const tr = createL1Tracker({ classroom: { wrong: 1, correct: 0 } }, 'he');
    expect(tr.onResult(classroom, false)).toEqual({ word: 'classroom', gloss: 'כיתה' });
  });

  it('a word with past right answers only is a first miss', () => {
    const tr = createL1Tracker({ classroom: { wrong: 0, correct: 4 } }, 'he');
    expect(tr.onResult(classroom, false)).toBeNull();
  });

  it('en: no hint, but the repeat miss still joins the next-encounter list (control group)', () => {
    const tr = createL1Tracker({ classroom: { wrong: 2 } }, 'en');
    expect(tr.onResult(classroom, false)).toBeNull();
    expect(tr.events).toEqual([]);
    expect(loadPending().has('classroom')).toBe(true);
  });

  it('next encounter: the first try in a LATER quiz is counted once, then the word leaves the list', () => {
    const first = createL1Tracker({ classroom: { wrong: 1 } }, 'he');
    first.onResult(classroom, false);
    expect(first.events).toEqual([{ e: 'l1h', i: 'classroom' }]); // not l1n: marked during this quiz
    const later = createL1Tracker({ classroom: { wrong: 2 } }, 'he');
    later.onResult(classroom, true);
    later.onResult(classroom, false); // a 2nd encounter in the same quiz is not "next" again
    expect(later.events.filter((x) => x.e.startsWith('l1n'))).toEqual([{ e: 'l1n_ok', i: 'classroom' }]);
  });

  it('a re-ask is not the next encounter', () => {
    markPending('classroom');
    const tr = createL1Tracker({}, 'he');
    tr.onResult(classroom, true, { firstTry: false });
    expect(tr.events).toEqual([]);
    expect(loadPending().has('classroom')).toBe(true);
  });

  it('the pending list survives broken storage', () => {
    localStorage.setItem('cde_l1h_pending', '{oops');
    expect(loadPending().size).toBe(0);
  });
});

describe('the gloss line in <MissHelp>', () => {
  it('Hebrew: an RTL line with the English word isolated LTR', () => {
    render(<MissHelp word={classroom} hint={{ word: 'classroom', gloss: 'כיתה' }} lang="he" />);
    const el = screen.getByTestId('l1-hint');
    expect(el).toHaveAttribute('dir', 'rtl');
    expect(el.textContent).toBe('classroom = כיתה');
    const bdi = el.querySelector('bdi[dir="ltr"]');
    expect(bdi.textContent).toBe('classroom');
  });

  it('Spanish: an LTR line', () => {
    render(<MissHelp word={classroom} hint={{ word: 'classroom', gloss: 'salón de clases' }} lang="es" />);
    const el = screen.getByTestId('l1-hint');
    expect(el).toHaveAttribute('dir', 'ltr');
    expect(el.textContent).toBe('classroom = salón de clases');
  });

  it('renders nothing without a hint', () => {
    const { container } = render(<MissHelp word={null} hint={null} lang="he" />);
    expect(container.innerHTML).toBe('');
  });
});

describe('in a quiz (ImageQuiz via useQuizState)', () => {
  // 8+ words so a first-try miss is re-asked (utils/reask.js): classroom first.
  const words = [classroom, ...WORDS.filter((w) => w.id !== 'classroom').slice(0, 8)].map((w) => ({
    ...w, _distractors: WORDS.filter((d) => d.id !== w.id).slice(0, 3),
  }));
  const renderQuiz = (lang, wordProgress = {}) => render(
    <ImageQuiz words={words} lang={lang} wordProgress={wordProgress} soundEnabled onToggleSound={vi.fn()} onComplete={vi.fn()} onQuit={vi.fn()} />,
  );
  const skip = () => fireEvent.click(screen.getByText(/skip/i));

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('he, word missed on an earlier visit: the gloss shows on the first miss now', () => {
    renderQuiz('he', { classroom: { wrong: 1, correct: 0 } });
    fireEvent.click(screen.getByRole('button', { name: words[0]._distractors[0].word }));
    expect(screen.getByTestId('l1-hint').textContent).toBe('classroom = כיתה');
  });

  it('he, a first miss with no history: no hint', () => {
    renderQuiz('he');
    skip();
    expect(screen.queryByTestId('l1-hint')).toBeNull();
  });

  it('he, missed twice in the same quiz: the hint shows on the re-ask, stays longer, then clears', () => {
    renderQuiz('he');
    for (let q = 0; q < 3; q += 1) { // classroom, w1, w2: all skipped
      skip();
      expect(screen.queryByTestId('l1-hint')).toBeNull();
      act(() => { vi.advanceTimersByTime(MISS_PAUSE_MS); });
    }
    skip(); // question 4 = the re-ask of classroom
    expect(screen.getByTestId('l1-hint').textContent).toBe('classroom = כיתה');
    act(() => { vi.advanceTimersByTime(MISS_PAUSE_MS); });
    expect(screen.getByTestId('l1-hint')).toBeInTheDocument(); // the extra reading time
    act(() => { vi.advanceTimersByTime(HINT_EXTRA_MS); });
    expect(screen.queryByTestId('l1-hint')).toBeNull();
  });

  it('en: no hint after a repeat miss, and the score is unchanged', () => {
    renderQuiz('en', { classroom: { wrong: 3 } });
    skip();
    expect(screen.queryByTestId('l1-hint')).toBeNull();
    expect(screen.getByText(`0/${words.length}`)).toBeInTheDocument();
  });

  it('sends the hint events in one batch when the quiz screen goes away', () => {
    const { unmount } = renderQuiz('he', { classroom: { wrong: 1 } });
    skip();
    expect(sendLearnBatch).not.toHaveBeenCalled();
    unmount();
    expect(sendLearnBatch).toHaveBeenCalledWith([{ e: 'l1h', i: 'classroom' }]);
  });
});
