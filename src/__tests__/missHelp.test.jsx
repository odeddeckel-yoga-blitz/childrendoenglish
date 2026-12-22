/* Miss help, for everyone since 12-22: after a MISS in every word quiz the RIGHT answer's picture + word shows in the flow
 * under the options while the word is spoken (after the child's own tap); on a repeat miss under he/es the word line is the
 * L1 gloss. No split: nothing is read from the kit, sent or stored for it. */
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

import { speakWord } from '../utils/sound';
import { sendLearnBatch } from '../utils/learnBeacon';
import { HINT_EXTRA_MS } from '../utils/l1Hint';
import { MISS_PAUSE_MS } from '../hooks/useQuizState';
import ImageQuiz from '../components/ImageQuiz';
import WordQuiz from '../components/WordQuiz';
import AudioQuiz from '../components/AudioQuiz';
import ListenMatchQuiz from '../components/ListenMatchQuiz';
import DailyReview from '../components/DailyReview';
import TodayRun from '../components/TodayRun';
import { WORDS } from '../data/words';
import { loadLocale } from '../utils/i18n';

const classroom = WORDS.find((w) => w.id === 'classroom');
const others = WORDS.filter((w) => w.id !== 'classroom' && w.hebrewTranslation).slice(0, 8);
const words = [classroom, ...others].map((w) => ({ ...w, _distractors: others.filter((d) => d.id !== w.id).slice(0, 3) }));
const wrongOption = words[0]._distractors[0];

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  vi.useFakeTimers();
});
afterEach(() => { vi.useRealTimers(); });

const card = () => screen.queryByTestId('miss-help');
const expectCardFor = (w) => {
  const el = screen.getByTestId('miss-help');
  expect(el).toHaveAttribute('data-word-id', w.id);
  expect(screen.getByTestId('miss-help-img')).toHaveAttribute('src', `/images/${w.id}.webp`);
  return el;
};

// The four useQuizState quizzes: word-name options (image) or picture options (the rest).
const QUIZZES = [
  ['image', ImageQuiz, () => screen.getByRole('button', { name: wrongOption.word })],
  ['word', WordQuiz, () => document.querySelector(`[data-option="${wrongOption.id}"]`)],
  ['audio', AudioQuiz, () => document.querySelector(`[data-option="${wrongOption.id}"]`)],
  ['listen', ListenMatchQuiz, () => document.querySelector(`[data-option="${wrongOption.id}"]`)],
];
const rightOption = (mode) => (mode === 'image'
  ? screen.getByRole('button', { name: classroom.word })
  : document.querySelector(`[data-option="${classroom.id}"]`));

describe.each(QUIZZES)('%s quiz', (mode, Quiz, wrong) => {
  const renderQuiz = (lang = 'en', wordProgress = {}) => render(
    <Quiz words={words} lang={lang} wordProgress={wordProgress} soundEnabled onToggleSound={vi.fn()} onComplete={vi.fn()} onQuit={vi.fn()} />,
  );

  it('a first miss shows the RIGHT answer\'s picture + word (en, no gloss), speaks the word, and adds no time', () => {
    renderQuiz('en');
    act(() => { vi.advanceTimersByTime(400); }); // any auto-play of the question itself
    speakWord.mockClear();
    expect(card()).toBeNull();
    fireEvent.click(wrong());
    const el = expectCardFor(classroom);
    expect(el.textContent).toBe('classroom');
    expect(screen.queryByTestId('l1-hint')).toBeNull();
    act(() => { vi.advanceTimersByTime(700); });
    expect(speakWord).toHaveBeenCalledWith('classroom');
    act(() => { vi.advanceTimersByTime(MISS_PAUSE_MS - 700); }); // main's miss beat, nothing added for the card
    expect(card()).toBeNull(); // next question
  });

  it('a right answer shows no miss card', () => {
    renderQuiz('he');
    fireEvent.click(rightOption(mode));
    expect(card()).toBeNull();
  });

  it('he, a repeat miss: the same card carries the gloss as its second layer, for main\'s extra reading time', () => {
    renderQuiz('he', { classroom: { wrong: 1, correct: 0 } });
    fireEvent.click(wrong());
    const el = expectCardFor(classroom);
    expect(screen.getByTestId('l1-hint').textContent).toBe('classroom = כיתה');
    expect(el).toContainElement(screen.getByTestId('l1-hint'));
    expect(screen.getAllByTestId('l1-hint')).toHaveLength(1); // not main's line as well
    act(() => { vi.advanceTimersByTime(MISS_PAUSE_MS); });
    expect(card()).not.toBeNull();
    act(() => { vi.advanceTimersByTime(HINT_EXTRA_MS); });
    expect(card()).toBeNull();
  });

  it('es, a repeat miss: the gloss line is LTR inside the card', async () => {
    await loadLocale('es');
    renderQuiz('es', { classroom: { wrong: 1, correct: 0 } });
    fireEvent.click(wrong());
    expect(expectCardFor(classroom)).toHaveAttribute('dir', 'ltr');
    expect(screen.getByTestId('l1-hint').textContent).toBe('classroom = salón de clases');
  });

  it('the card itself sends and stores nothing (no split)', () => {
    window.kitArm = vi.fn(() => 1);
    const { unmount } = renderQuiz('es');
    fireEvent.click(wrong());
    expectCardFor(classroom);
    unmount();
    expect(sendLearnBatch).not.toHaveBeenCalled(); // a first miss: no gloss, so no l1h either
    expect(window.kitArm).not.toHaveBeenCalledWith('misshelp');
    expect(Object.keys(localStorage).filter((k) => /misshelp|mh_pending/.test(k))).toEqual([]);
    delete window.kitArm;
  });
});

describe('Daily Review', () => {
  const props = { words: words.slice(0, 3), stats: { wordProgress: {} }, lang: 'en', canRead: true, onComplete: vi.fn(), onBack: vi.fn() };

  const opt = (pred) => [...document.querySelectorAll('[data-option]')].find((b) => pred(b.dataset.option));

  it('a miss shows the right picture + word and speaks it; a skip too; a right answer none', () => {
    const { unmount } = render(<DailyReview {...props} />);
    fireEvent.click(opt((id) => id !== classroom.id));
    expectCardFor(classroom);
    act(() => { vi.advanceTimersByTime(700); });
    expect(speakWord).toHaveBeenCalledWith('classroom');
    act(() => { vi.advanceTimersByTime(600); });
    expect(card()).toBeNull();
    fireEvent.click(screen.getByText(/skip/i));
    expectCardFor(words[1]);
    act(() => { vi.advanceTimersByTime(1300); });
    fireEvent.click(opt((id) => id === words[2].id));
    expect(card()).toBeNull();
    unmount();
    expect(sendLearnBatch).not.toHaveBeenCalled();
  });
});

describe('Today run', () => {
  const props = (wp = {}, lang = 'en') => ({ words: words.slice(0, 3), stats: { wordProgress: wp }, lang, canRead: true, onComplete: vi.fn(), onBack: vi.fn() });

  it('picture probe: a miss shows the right picture + word and speaks it after the tap', () => {
    render(<TodayRun {...props()} />);
    speakWord.mockClear();
    const wrongBtn = [...document.querySelectorAll('button[data-word]')].find((b) => b.dataset.word !== classroom.id);
    fireEvent.click(wrongBtn);
    expectCardFor(classroom);
    act(() => { vi.advanceTimersByTime(700); });
    expect(speakWord).toHaveBeenCalledWith('classroom');
  });

  it('hear probe, he repeat miss: one word line (in the card, with the gloss), not two', () => {
    render(<TodayRun {...props({ classroom: { correct: 2, wrong: 1 } }, 'he')} />);
    const wrongBtn = [...document.querySelectorAll('button[data-word]')].find((b) => b.dataset.word !== classroom.id);
    fireEvent.click(wrongBtn);
    expectCardFor(classroom);
    expect(screen.getByTestId('l1-hint').textContent).toBe('classroom = כיתה');
    expect(screen.queryAllByText('classroom', { exact: true })).toHaveLength(1); // the <bdi> in the gloss line
  });

  it('hear probe, a right answer: the word line shows (as on main), no card', () => {
    render(<TodayRun {...props({ classroom: { correct: 2, wrong: 1 } }, 'he')} />);
    fireEvent.click(document.querySelector(`button[data-word="${classroom.id}"]`));
    expect(card()).toBeNull();
    expect(screen.getAllByText('classroom', { exact: true }).length).toBeGreaterThanOrEqual(1);
  });
});
