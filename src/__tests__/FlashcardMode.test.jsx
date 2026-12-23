import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import FlashcardMode from '../components/FlashcardMode';
import { speakWord } from '../utils/sound';
import { spacedRepetitionSort } from '../utils/spaced-repetition';

// Mock sound module
vi.mock('../utils/sound', () => ({
  playSound: vi.fn(),
  whenWordAudioDone: (_ms, cb) => cb(), stopWordAudio: vi.fn(),
  speakWord: vi.fn(),
  isTTSAvailable: () => true,
  initTTS: vi.fn(),
}));

vi.mock('../utils/haptic', () => ({
  haptic: vi.fn(),
}));

// Wrap spaced-repetition so we can override in the finished-state test
vi.mock('../utils/spaced-repetition', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    spacedRepetitionSort: vi.fn((...args) => actual.spacedRepetitionSort(...args)),
  };
});

const defaultProps = {
  stats: { wordProgress: {} },
  lang: 'en',
  canRead: true,
  onUpdateStats: vi.fn(),
  onBack: vi.fn(),
};

describe('FlashcardMode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Restore the real implementation for most tests
    spacedRepetitionSort.mockImplementation(
      (...args) => {
        // Use inline re-implementation of the sort to avoid circular import
        const [words, wordProgress] = args;
        const now = Date.now();
        const DAY = 86400000;
        return [...words].sort((a, b) => {
          const cardA = wordProgress[a.id];
          const cardB = wordProgress[b.id];
          const scoreA = !cardA ? 1 : ((now - cardA.lastSeen) / DAY >= cardA.interval ? 2 : 0);
          const scoreB = !cardB ? 1 : ((now - cardB.lastSeen) / DAY >= cardB.interval ? 2 : 0);
          if (scoreA !== scoreB) return scoreB - scoreA;
          return Math.random() - 0.5;
        });
      }
    );
  });

  it('shows the Hebrew translation only in the Hebrew interface, none in English', () => {
    const card = [{ id: 'cat', word: 'cat', category: 'animals', definition: 'A pet', exampleSentence: 'A cat.', hebrewTranslation: 'חתול' }];
    const { unmount } = render(<FlashcardMode {...defaultProps} words={card} />);
    expect(screen.queryByText('חתול')).not.toBeInTheDocument();
    unmount();
    render(<FlashcardMode {...defaultProps} lang="he" words={card} />);
    expect(screen.getByText('חתול')).toBeInTheDocument();
  });

  it('renders flashcard progress bar', () => {
    render(<FlashcardMode {...defaultProps} />);
    expect(screen.getByRole('progressbar', { name: 'Flashcard progress' })).toBeInTheDocument();
  });

  it('shows card counter (1 / N)', () => {
    render(<FlashcardMode {...defaultProps} />);
    expect(screen.getByText(/1 \//)).toBeInTheDocument();
  });

  it('hides Know It and Still Learning buttons before flip', () => {
    render(<FlashcardMode {...defaultProps} />);
    expect(screen.queryByText('Know It')).not.toBeInTheDocument();
    expect(screen.queryByText('Still Learning')).not.toBeInTheDocument();
  });

  it('shows buttons and swipe hint after flipping card', () => {
    render(<FlashcardMode {...defaultProps} />);
    // Click the card to flip it
    fireEvent.click(screen.getByRole('button', { name: /flip/i }));
    expect(screen.getByText('Know It')).toBeInTheDocument();
    expect(screen.getByText('Still Learning')).toBeInTheDocument();
    expect(screen.getByText('Swipe right = Know it, Swipe left = Still learning')).toBeInTheDocument();
  });

  it('speaks the word on every flip to the word side, for a child who can read too (12-22 review: only pre-readers heard it)', () => {
    vi.useFakeTimers();
    const card = [{ id: 'cat', word: 'cat', category: 'animals', definition: 'A pet', exampleSentence: 'A cat.', hebrewTranslation: 'חתול' }];
    for (const canRead of [true, false]) {
      speakWord.mockClear();
      const { unmount } = render(<FlashcardMode {...defaultProps} canRead={canRead} words={card} />);
      const flip = () => { fireEvent.click(screen.getByRole('button', { name: /flip/i })); act(() => { vi.advanceTimersByTime(300); }); };
      expect(speakWord).not.toHaveBeenCalled();          // the picture side stays silent
      flip(); expect(speakWord).toHaveBeenCalledTimes(1); expect(speakWord).toHaveBeenCalledWith('cat');
      flip(); expect(speakWord).toHaveBeenCalledTimes(1); // back to the picture
      flip(); expect(speakWord).toHaveBeenCalledTimes(2);
      unmount();
    }
    vi.useRealTimers();
  });

  it('renders back button with aria-label', () => {
    render(<FlashcardMode {...defaultProps} />);
    expect(screen.getByLabelText('Back to menu')).toBeInTheDocument();
  });

  it('calls onBack when back button clicked', () => {
    render(<FlashcardMode {...defaultProps} />);
    fireEvent.click(screen.getByLabelText('Back to menu'));
    expect(defaultProps.onBack).toHaveBeenCalled();
  });

  it('mouse drag right marks Know It and advances (desktop swipe)', () => {
    vi.useFakeTimers();
    const { container } = render(<FlashcardMode {...defaultProps} />);
    const card = container.querySelector('.flashcard-container');
    fireEvent.mouseDown(card, { clientX: 100, clientY: 100, button: 0 });
    fireEvent.mouseUp(card, { clientX: 220, clientY: 105 });
    // The advance lands after the 400ms swipe-overlay flash
    act(() => { vi.advanceTimersByTime(500); });
    expect(screen.getByText(/2 \//)).toBeInTheDocument();
    // The drag must not fall through as a click that flips the next card
    expect(screen.queryByText('Know It')).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it('shows finished state when cards exhausted', () => {
    spacedRepetitionSort.mockReturnValue([]);
    render(<FlashcardMode {...defaultProps} />);
    expect(screen.getByText('No cards to review!')).toBeInTheDocument();
  });

  it('shows custom word count when words prop is provided', () => {
    const makeWord = (id, word) => ({
      id, word, definition: `A ${word}`, phonetic: `/${word}/`,
      exampleSentence: `I see a ${word}.`, hebrewTranslation: word,
      category: 'test', imageUrl: `/img/${word}.webp`,
    });
    const words = [makeWord('cat', 'cat'), makeWord('dog', 'dog'), makeWord('bird', 'bird')];
    render(
      <FlashcardMode
        stats={{ wordProgress: {} }}
        words={words}
        onUpdateStats={vi.fn()}
        onBack={vi.fn()}
      />
    );
    expect(screen.getByText('1 / 3')).toBeInTheDocument();
  });
});
