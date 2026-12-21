// 12-22: a quiz now starts once question 1's photos are in, so a later question can open before (or without) its photos.
// Whatever happens to them, the question must stay answerable: the photo, or the word / its meaning in its place.
import { render, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../utils/sound', () => ({
  playSound: vi.fn(), whenWordAudioDone: (_ms, cb) => cb(), stopWordAudio: vi.fn(), speakWord: vi.fn(() => Promise.resolve(true)),
  isTTSAvailable: () => true, isSlowAudio: () => false, setSlowAudio: vi.fn(), initTTS: vi.fn(),
}));
vi.mock('../utils/haptic', () => ({ haptic: vi.fn() }));
vi.mock('../utils/learnBeacon', () => ({ sendLearn: vi.fn(), sendLearnBatch: vi.fn() }));

import ImageQuiz from '../components/ImageQuiz';
import WordQuiz from '../components/WordQuiz';
import AudioQuiz from '../components/AudioQuiz';
import ListenMatchQuiz from '../components/ListenMatchQuiz';
import { WORDS } from '../data/words';
import { CORRECT_PAUSE_MS } from '../hooks/useQuizState';

const w = (id) => WORDS.find((x) => x.id === id);
// Question 2 shares two pictures (dog, fish) with question 1, as small sets always do.
const QUIZ = [
  { ...w('cat'), _distractors: [w('dog'), w('fish'), w('bird')] },
  { ...w('dog'), _distractors: [w('fish'), w('horse'), w('cow')] },
];
const props = { words: QUIZ, lang: 'en', soundEnabled: true, onToggleSound: vi.fn(), onComplete: vi.fn(), onQuit: vi.fn() };
const card = (id) => document.querySelector(`[data-option="${id}"]`);
const cards = () => [...document.querySelectorAll('[data-option]')];
const loadAll = () => cards().forEach((c) => c.querySelector('img') && fireEvent.load(c.querySelector('img')));
const shown = (c) => !!c.querySelector('img.opacity-100') || c.textContent.includes(w(c.dataset.option).word);
const wait = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

describe('a question is answerable whatever its photos do', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  for (const [name, Quiz] of [['WordQuiz', WordQuiz], ['AudioQuiz', AudioQuiz], ['ListenMatchQuiz', ListenMatchQuiz]]) {
    it(`${name}: photos that hang on question 1 become words after the wait`, async () => {
      render(<Quiz {...props} />);
      expect(cards()).toHaveLength(4);
      await wait(7100);
      expect(cards().filter((c) => !shown(c)).map((c) => c.dataset.option)).toEqual([]);
    });

    it(`${name}: on question 2, photos it shares with question 1 are shown again and the ones that hang become words`, async () => {
      render(<Quiz {...props} />);
      loadAll();
      fireEvent.click(card('cat'));
      await wait(CORRECT_PAUSE_MS + 50);
      expect(card('horse')).not.toBeNull();
      for (const id of ['dog', 'fish']) if (card(id).querySelector('img')) fireEvent.load(card(id).querySelector('img')); // in cache: load at once
      expect(card('dog').querySelector('img.opacity-100')).not.toBeNull();
      await wait(7100);
      expect(cards().filter((c) => !shown(c)).map((c) => c.dataset.option)).toEqual([]);
      expect(card('horse').textContent).toContain('horse');
      expect(card('dog').querySelector('img')).not.toBeNull(); // a loaded photo is never swapped for the word
    });

    it(`${name}: a photo that fails twice becomes its word`, () => {
      render(<Quiz {...props} />);
      const img = card('bird').querySelector('img');
      fireEvent.error(img); fireEvent.error(img);
      expect(card('bird').textContent).toContain('bird');
    });
  }

  it('WordQuiz: the browser really asks for a shared photo again on question 2 (a kept <img> never fires load)', async () => {
    render(<WordQuiz {...props} />);
    loadAll();
    const before = card('dog').querySelector('img');
    fireEvent.click(card('cat'));
    await wait(CORRECT_PAUSE_MS + 50);
    expect(card('dog').querySelector('img') !== before || before.classList.contains('opacity-100')).toBe(true);
  });

  it('ImageQuiz: a photo that hangs or fails on a later question shows the meaning, and the options stay', async () => {
    render(<ImageQuiz {...props} />);
    const img = () => document.querySelector('[data-quiz-prompt] img');
    fireEvent.load(img());
    fireEvent.click(document.querySelector('[data-word="cat"]'));
    await wait(CORRECT_PAUSE_MS + 50);
    expect(document.querySelectorAll('[data-word]')).toHaveLength(4);
    expect(document.querySelector('[data-quiz-prompt]').textContent).toBe('');
    fireEvent.error(img()); fireEvent.error(img());
    expect(document.querySelector('[data-quiz-prompt]').textContent).toContain(w('dog').definition);
  });

  it('ImageQuiz: a hanging photo shows the meaning after the wait', async () => {
    render(<ImageQuiz {...props} />);
    await wait(7100);
    expect(document.querySelector('[data-quiz-prompt]').textContent).toContain(w('cat').definition);
  });
});
