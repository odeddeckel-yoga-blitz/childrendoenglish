import { render, screen, act, fireEvent } from '@testing-library/react';
import { speakWord } from '../utils/sound';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import AudioQuiz from '../components/AudioQuiz';

vi.mock('../utils/sound', () => ({
  playSound: vi.fn(),
  whenWordAudioDone: (_ms, cb) => cb(), stopWordAudio: vi.fn(),
  speakWord: vi.fn(),
  isTTSAvailable: () => true,
  initTTS: vi.fn(),
  isSlowAudio: () => false,
  setSlowAudio: vi.fn(),
}));

vi.mock('../utils/learnBeacon', () => ({ sendLearn: vi.fn(), sendLearnBatch: vi.fn() }));
import { sendLearn } from '../utils/learnBeacon';

vi.mock('../utils/haptic', () => ({
  haptic: vi.fn(),
}));

import { WORDS } from '../data/words';

const testWords = WORDS.slice(0, 10);

const defaultProps = {
  words: testWords,
  lang: 'en',
  soundEnabled: true,
  onToggleSound: vi.fn(),
  onComplete: vi.fn(),
  onQuit: vi.fn(),
};

describe('AudioQuiz', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders quiz header with score', () => {
    render(<AudioQuiz {...defaultProps} />);
    expect(screen.getByText('0/10')).toBeInTheDocument();
  });

  it('renders speaker button with hear again label', () => {
    render(<AudioQuiz {...defaultProps} />);
    expect(screen.getByLabelText('Tap to hear again')).toBeInTheDocument();
  });

  it('shows "Tap to hear again" hint text', () => {
    render(<AudioQuiz {...defaultProps} />);
    expect(screen.getByText('Tap to hear again')).toBeInTheDocument();
  });

  it('renders 4 image options', () => {
    render(<AudioQuiz {...defaultProps} />);
    // the photos are decorative (alt=\"\"); each answer button carries the word (CUX10)
    expect(document.querySelectorAll('button img').length).toBe(4);
  });

  it('names each picture answer button by its word', () => {
    render(<AudioQuiz {...defaultProps} />);
    const buttons = [...document.querySelectorAll('button')].filter((b) => b.querySelector('img'));
    expect(buttons).toHaveLength(4);
    buttons.forEach((b) => expect(b.getAttribute('aria-label')).toBeTruthy());
  });

  it('shows skip button', () => {
    render(<AudioQuiz {...defaultProps} />);
    expect(screen.getByText('Skip this word')).toBeInTheDocument();
  });

  // iOS can block the first word outside a tap: the speaker then pulses with a
  // "tap to hear the word" line, and a tap clears it.
  it('pulses the speaker when the auto-played word was blocked', async () => {
    vi.useFakeTimers();
    speakWord.mockResolvedValue(false);
    render(<AudioQuiz {...defaultProps} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(400); });
    expect(screen.getByText('Tap to hear the word')).toBeInTheDocument();
    const btn = document.querySelector('[data-need-tap]');
    expect(btn).not.toBeNull();
    fireEvent.click(btn);
    expect(document.querySelector('[data-need-tap]')).toBeNull();
    vi.useRealTimers();
  });

  it('no pulse when the word played', async () => {
    vi.useFakeTimers();
    speakWord.mockResolvedValue(true);
    render(<AudioQuiz {...defaultProps} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(400); });
    expect(document.querySelector('[data-need-tap]')).toBeNull();
    vi.useRealTimers();
  });

  // 11-07: a new player's first question tallies whether the word played, so "couldn't hear it" is visible.
  it('first quiz, question 1: tallies a blocked autoplay and the tap to hear', async () => {
    vi.useFakeTimers();
    speakWord.mockReturnValue(false);
    render(<AudioQuiz {...defaultProps} firstQuiz />);
    await act(async () => { vi.advanceTimersByTime(400); await Promise.resolve(); });
    expect(sendLearn).toHaveBeenCalledWith('onb', 'q1_audio_blocked');
    expect(screen.getByText('Tap to hear the word')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Tap to hear again'));
    expect(sendLearn).toHaveBeenCalledWith('onb', 'q1_hear_tap');
    vi.useRealTimers();
  });
  // 11-18: speakWord resolves null when a newer word or a stop replaced it; that is neither blocked nor ok.
  it('a replaced word (null): no pulse and no q1 tally', async () => {
    vi.useFakeTimers();
    sendLearn.mockClear();
    speakWord.mockResolvedValue(null);
    render(<AudioQuiz {...defaultProps} firstQuiz />);
    await act(async () => { await vi.advanceTimersByTimeAsync(400); });
    expect(document.querySelector('[data-need-tap]')).toBeNull();
    expect(sendLearn).not.toHaveBeenCalledWith('onb', 'q1_audio_blocked');
    expect(sendLearn).not.toHaveBeenCalledWith('onb', 'q1_audio_ok');
    vi.useRealTimers();
  });
  it('not a first quiz: no onb tallies', async () => {
    vi.useFakeTimers();
    speakWord.mockReturnValue(true);
    render(<AudioQuiz {...defaultProps} />);
    await act(async () => { vi.advanceTimersByTime(400); await Promise.resolve(); });
    expect(sendLearn).not.toHaveBeenCalledWith('onb', expect.anything());
    vi.useRealTimers();
  });

  // 11-20: a new player's first audio quiz shows the word before the answer (a muted device was a dead end).
  it('first quiz: the word is on screen before answering; later quizzes keep it hidden', () => {
    const { unmount } = render(<AudioQuiz {...defaultProps} firstQuiz />);
    expect(screen.getByTestId('audio-word')).toHaveTextContent(testWords[0].word);
    unmount();
    render(<AudioQuiz {...defaultProps} />);
    expect(screen.queryByTestId('audio-word')).toBeNull();
  });

  it('first quiz: tallies how the tab arrived (q1_src_*), from the class land-beacon kept', () => {
    sessionStorage.setItem('cde_src', 'ai');
    render(<AudioQuiz {...defaultProps} firstQuiz />);
    expect(sendLearn).toHaveBeenCalledWith('onb', 'q1_src_ai');
    sessionStorage.clear();
  });

  // 11-21: every audio quiz shows the word when the kid may not hear it (hooks/useSoundFallback.js).
  describe('sound fallback (word on screen when sound fails)', () => {
    const fallback = () => screen.queryByTestId('sound-fallback');
    const start = async () => { await act(async () => { await vi.advanceTimersByTimeAsync(400); }); };
    const pick = () => fireEvent.click([...document.querySelectorAll('button')].find((b) => b.querySelector('img')));
    beforeEach(() => { vi.useFakeTimers(); sendLearn.mockClear(); });
    afterEach(() => { vi.useRealTimers(); });

    it('no reveal before the kid had ~6 s after the word played; then the word, LTR', async () => {
      speakWord.mockResolvedValue(true);
      render(<AudioQuiz {...defaultProps} />);
      await start();
      await act(async () => { await vi.advanceTimersByTimeAsync(5500); });
      expect(fallback()).toBeNull();
      expect(screen.queryByTestId('audio-word')).toBeNull();
      await act(async () => { await vi.advanceTimersByTimeAsync(600); });
      expect(fallback()).toHaveAttribute('data-reason', 'wait');
      expect(screen.getByText("Can't hear it? Here's the word:")).toBeInTheDocument();
      expect(screen.getByTestId('audio-word')).toHaveTextContent(testWords[0].word);
      expect(screen.getByTestId('audio-word')).toHaveAttribute('dir', 'ltr');
      expect(sendLearn).toHaveBeenCalledWith('sfb', 'aq_wait');
    });

    it('an answer inside the wait: no reveal and no count', async () => {
      speakWord.mockResolvedValue(true);
      render(<AudioQuiz {...defaultProps} />);
      await start();
      await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
      pick();
      await act(async () => { await vi.advanceTimersByTimeAsync(300); });
      expect(fallback()).toBeNull();
      expect(sendLearn).not.toHaveBeenCalledWith('sfb', expect.anything());
    });

    it('a refused or failed playback reveals at once', async () => {
      speakWord.mockResolvedValue(false);
      render(<AudioQuiz {...defaultProps} />);
      expect(fallback()).toBeNull(); // not before the play was even tried
      await start();
      expect(fallback()).toHaveAttribute('data-reason', 'fail');
      expect(sendLearn).toHaveBeenCalledWith('sfb', 'aq_fail');
    });

    it('two replay taps reveal; one does not', async () => {
      speakWord.mockResolvedValue(true);
      render(<AudioQuiz {...defaultProps} />);
      await start();
      fireEvent.click(screen.getByLabelText('Tap to hear again'));
      expect(fallback()).toBeNull();
      fireEvent.click(screen.getByLabelText('Tap to hear again'));
      expect(fallback()).toHaveAttribute('data-reason', 'replay');
      expect(sendLearn).toHaveBeenCalledWith('sfb', 'aq_replay');
      expect(sendLearn.mock.calls.filter((c) => c[0] === 'sfb')).toHaveLength(1); // once per question
    });

    it('app sound switched off: nothing to listen to, so the word shows', async () => {
      speakWord.mockResolvedValue(true);
      render(<AudioQuiz {...defaultProps} soundEnabled={false} />);
      expect(fallback()).toHaveAttribute('data-reason', 'off');
      expect(sendLearn).toHaveBeenCalledWith('sfb', 'aq_off');
    });

    it('a replaced word (null) never reveals', async () => {
      speakWord.mockResolvedValue(null);
      render(<AudioQuiz {...defaultProps} />);
      await start();
      await act(async () => { await vi.advanceTimersByTimeAsync(10000); });
      expect(fallback()).toBeNull();
    });

    it('a first quiz already shows the word: no second word and no count', async () => {
      speakWord.mockResolvedValue(false);
      render(<AudioQuiz {...defaultProps} firstQuiz />);
      await start();
      await act(async () => { await vi.advanceTimersByTimeAsync(7000); });
      expect(fallback()).toBeNull();
      expect(screen.getAllByTestId('audio-word')).toHaveLength(1);
      expect(sendLearn).not.toHaveBeenCalledWith('sfb', expect.anything());
    });
  });
});
