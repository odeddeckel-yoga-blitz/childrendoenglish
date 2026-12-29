// The word stops when the question or the card changes (12-29). Before, only the next question's own word replaced it, 0.3 s
// later: a clip that had not ended by then (a slow connection, a device whose sound output hangs) went on over the next question,
// and a replay still waiting spoke on the next screen when the child left. The real sound code runs here on a fake <audio> that
// never says it has ended.
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { WORDS } from '../data/words';

vi.mock('../utils/storage', async (orig) => ({ ...(await orig()), isSoundEnabled: () => true }));
vi.mock('../utils/haptic', () => ({ haptic: vi.fn() }));

class FakeAudio extends EventTarget {
  static made = [];
  constructor() { super(); this.paused = true; this.ended = false; this.readyState = 4; this.currentTime = 0; this.duration = 9; this.playbackRate = 1; FakeAudio.made.push(this); }
  play() { this.paused = false; this.onplaying?.(); return Promise.resolve(); }
  pause() { this.paused = true; this.dispatchEvent(new Event('pause')); }
}
/** What is sounding now. */
const heard = () => FakeAudio.made.filter((a) => !a.paused).map((a) => a.src.replace(/^.*\/|\.[^.]*$|\?.*$/g, ''));
const pass = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const words = WORDS.filter((w) => /^[a-z]+$/.test(w.id)).slice(0, 4).map((w, i) => ({ ...w, _distractors: WORDS.slice(20 + 3 * i, 23 + 3 * i) }));
const quizProps = { words, lang: 'en', soundEnabled: true, onToggleSound: vi.fn(), onComplete: vi.fn(), onAnswer: vi.fn(), wordProgress: {} };

let sound;
const old = globalThis.Audio;
beforeEach(async () => {
  cleanup(); vi.resetModules(); FakeAudio.made = []; globalThis.Audio = FakeAudio;
  globalThis.speechSynthesis.getVoices = () => [{ lang: 'en-US', localService: true }];
  sound = await import('../utils/sound');
  await sound.initTTS();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
});
afterEach(() => { cleanup(); vi.useRealTimers(); globalThis.Audio = old; });

for (const name of ['AudioQuiz', 'ListenMatchQuiz']) {
  describe(name, () => {
    const start = async () => {
      const { default: Quiz } = await import(`../components/${name}.jsx`);
      const r = render(<Quiz {...quizProps} />);
      await pass(350);
      expect(heard()).toEqual([words[0].id]);
      return r;
    };
    const now = () => Number(document.querySelector('[role=progressbar]').getAttribute('aria-valuenow'));
    const until = async (index) => { for (let i = 0; i < 600 && now() !== index; i++) await pass(10); expect(now()).toBe(index); };

    it('a right answer: quiet the moment the next question is there, then its own word', async () => {
      await start();
      fireEvent.click(screen.getByRole('button', { name: words[0].word }));
      await until(1);
      expect(heard()).toEqual([]);
      await pass(350);
      expect(heard()).toEqual([words[1].id]);
    });
    it('a wrong answer: its replay does not reach the next question either', async () => {
      await start();
      fireEvent.click(screen.getByRole('button', { name: words[0]._distractors[0].word }));
      await until(1);
      expect(heard()).toEqual([]);
    });
    it('leaving in the middle: quiet, and no late replay on the next screen', async () => {
      const r = await start();
      fireEvent.click(screen.getByRole('button', { name: words[0]._distractors[0].word }));
      r.unmount();
      expect(heard()).toEqual([]);
      await pass(1000);
      expect(heard()).toEqual([]);
    });
  });
}

describe('FlashcardMode', () => {
  it('the next card, and the end of the deck, are quiet', async () => {
    const { default: Cards } = await import('../components/FlashcardMode.jsx');
    render(<Cards words={words.slice(0, 2)} stats={{ wordProgress: {} }} lang="en" onUpdateStats={vi.fn()} onBack={vi.fn()} />);
    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByText('Show the word').closest('button'));
      await pass(250);
      expect(heard()).toHaveLength(1);
      fireEvent.click(screen.getAllByText('Know It')[0].closest('button'));
      await pass(410);
      expect(heard()).toEqual([]);
    }
    expect(screen.getByText('Session Complete!')).toBeInTheDocument();
  });
});

describe('sound.js', () => {
  it('the wait before the next question counts the slow button', async () => {
    void sound.speakWord('dog');
    const a = FakeAudio.made.at(-1); a.duration = 1.2; a.playbackRate = 0.75;
    const tick = setInterval(() => { a.currentTime += 0.0375; }, 50);
    const next = vi.fn();
    sound.whenWordAudioDone(5000, next);
    await vi.advanceTimersByTimeAsync(1500);
    expect(next).not.toHaveBeenCalled(); // 1.2 s of sound takes 1.6 s
    await vi.advanceTimersByTimeAsync(300);
    expect(next).toHaveBeenCalledTimes(1);
    clearInterval(tick);
  });
});
