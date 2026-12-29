// 12-22 review: English inside the Hebrew interface needs its own left-to-right box. The letters icon on the first-visit home read
// "bA", example sentences on the Learn Words card put the full stop on the wrong side, and its topic badge was English.
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeAll } from 'vitest';
import Menu from '../components/Menu';
import LearnMode from '../components/LearnMode';
import PersonalWordList from '../components/PersonalWordList';
import { WORDS } from '../data/words';
import { loadHebrew } from '../utils/i18n';

vi.mock('../utils/sound', () => ({ speakWord: vi.fn(), playSound: vi.fn(), stopWordAudio: vi.fn(), whenWordAudioDone: (_ms, cb) => cb(), isTTSAvailable: () => true, initTTS: vi.fn() }));
const noop = () => {};

describe('English text inside the Hebrew interface', () => {
  beforeAll(async () => { await loadHebrew(); document.documentElement.dir = 'rtl'; });

  it('home (first visit): the letters icon is Ab, left to right', () => {
    const base = { stats: { totalQuizzes: 0, badges: [], wordProgress: {}, dailyGoal: {}, currentStreak: 0, longestStreak: 0 }, lang: 'he', activePlayer: { id: '1', name: 'Dana', avatar: '🦊', canRead: true }, playerCount: 1, onNavigate: noop, onToggleDark: noop, onToggleSound: noop, onOpenProfilePicker: noop };
    const { container } = render(<Menu {...base} />);
    const icon = [...container.querySelectorAll('[data-m1="letters"] [aria-hidden="true"]')].find((el) => el.textContent === 'Ab');
    expect(icon).toBeTruthy();
    // a drawing since 12-29 (scripts/hub/art.mjs abc): the letters have fixed places, the A on the left
    expect([...icon.querySelectorAll('text')].sort((a, b) => a.getAttribute('x') - b.getAttribute('x')).map((x) => x.textContent).join('')).toBe('Ab');
  });

  it('Learn Words card: sentence, definition and phonetic are left to right; the topic badge is Hebrew', () => {
    const { container } = render(<LearnMode stats={{ wordProgress: {} }} lang="he" onBack={noop} />);
    fireEvent.click(container.querySelector('[data-word-index="0"]'));
    const w = WORDS.find((x) => x.word === screen.getByRole('heading', { level: 3 }).textContent);
    for (const text of [`"${w.exampleSentence}"`, w.definition, w.phonetic]) {
      expect(screen.getByText(text).closest('[dir]'), text).toHaveAttribute('dir', 'ltr');
    }
    expect(screen.queryByText(w.category)).toBeNull();
  });

  it('My words list: the topic of a suggested word is Hebrew', () => {
    render(<PersonalWordList lang="he" onStartQuiz={noop} onLearn={noop} onFlashcard={noop} onBack={noop} />);
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'cat' } });
    const cat = screen.getAllByRole('option').find((o) => o.textContent.includes('cat'));
    expect(cat.textContent).toContain('חיות');
    expect(cat.textContent).not.toContain('animals');
  });
});
