// 12-22 review: in Hebrew the result screen read "5 / 3" for 3 out of 5 (two flex items in a right-to-left row), and "n / m"
// counters with spaces around the slash flip the same way. A count must sit in its own left-to-right box.
import { render, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import ResultScreen from '../components/ResultScreen';
import BadgesView from '../components/BadgesView';
import LetterFix from '../components/LetterFix';
import SentenceGap from '../components/SentenceGap';
import LearnMode from '../components/LearnMode';
import FlashcardMode from '../components/FlashcardMode';
import { WORDS } from '../data/words';
import { loadHebrew, t } from '../utils/i18n';

vi.mock('../utils/sound', () => ({ speakWord: vi.fn(), playSound: vi.fn(), stopWordAudio: vi.fn(), whenWordAudioDone: (_ms, cb) => cb(), isTTSAvailable: () => true, initTTS: vi.fn() }));
vi.mock('../utils/haptic', () => ({ haptic: vi.fn() }));

const words = WORDS.filter((w) => /^[a-z]{4,}$/.test(w.word)).slice(0, 5);
const noop = () => {};

// every element whose own text is "n / m" (or "/ m") with a space, with its nearest dir
const counts = (root) => [...root.querySelectorAll('*')]
  .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3) && /^\s*\d*\s*\/ \d+\s*$/.test(el.textContent))
  .map((el) => [el.textContent, el.closest('[dir]')?.getAttribute('dir')]);

describe('counts keep their order in Hebrew', () => {
  beforeAll(() => loadHebrew());
  beforeEach(() => { document.documentElement.dir = 'rtl'; });
  const cases = {
    ResultScreen: () => <ResultScreen results={{ score: 3, total: 5, answers: [] }} lang="he" onPlayAgain={noop} onMenu={noop} />,
    BadgesView: () => <BadgesView stats={{ badges: [], wordProgress: {} }} lang="he" onBack={noop} />,
    LetterFix: () => <LetterFix words={words} lang="he" onBack={noop} />,
    SentenceGap: () => <SentenceGap words={words} lang="he" onBack={noop} />,
    LearnMode: () => <LearnMode stats={{ wordProgress: {} }} lang="he" onBack={noop} />,
    FlashcardMode: () => <FlashcardMode stats={{ wordProgress: {} }} words={words} lang="he" onUpdateStats={noop} onBack={noop} />,
  };
  for (const [name, el] of Object.entries(cases)) {
    it(name, () => {
      const { container } = render(el());
      if (name === 'LearnMode') fireEvent.click(container.querySelector('[data-word-index="0"]'));
      const found = counts(container);
      expect(found.length).toBeGreaterThan(0);
      for (const [text, dir] of found) expect(dir, `"${text}"`).toBe('ltr');
    });
  }
  it('Learning Path progress has no spaces around the slash ("3/8" is one left-to-right number, "3 / 8" flips)', () => {
    expect(t('lessonProgress', 'he', { done: 3, total: 8 })).toMatch(/^3\/8 /);
  });
  it('the score and the total share one left-to-right row', () => {
    const { getByText } = render(cases.ResultScreen());
    expect(getByText('3').parentElement).toBe(getByText('/ 5').parentElement);
    expect(getByText('3').parentElement).toHaveAttribute('dir', 'ltr');
  });
});
