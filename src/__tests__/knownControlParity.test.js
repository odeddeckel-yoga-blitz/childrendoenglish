// Known split (src/utils/visitorArm.js, salt 'known'): the CONTROL (arm 0) and uncounted (null) devices must write
// exactly what main wrote before the split. MAIN_UPDATE below is main's updateWordSR as of da292973, copied verbatim
// (only Date.now() kept); the branch's updateWordSR is compared to it byte for byte (JSON.stringify) over a random
// answer sequence, with every call-site variant (quiz, Today with firstTry, flashcard self-report).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { updateWordSR } from '../utils/spaced-repetition';
import { setArmForTests } from '../utils/visitorArm';

const SR_INTERVALS = [1, 3, 7, 14, 30];
const MAIN_UPDATE = (wordProgress, wordId, correct) => {
  const card = wordProgress[wordId] || { lastSeen: 0, interval: 1, correct: 0, wrong: 0 };
  if (correct) {
    const currentIdx = SR_INTERVALS.indexOf(card.interval);
    let nextInterval;
    if (currentIdx >= 0 && currentIdx < SR_INTERVALS.length - 1) {
      nextInterval = SR_INTERVALS[currentIdx + 1];
    } else if (card.interval >= 30) {
      nextInterval = Math.min(card.interval * 2, 60);
    } else {
      nextInterval = SR_INTERVALS[1];
    }
    return { ...wordProgress, [wordId]: { ...card, lastSeen: Date.now(), interval: nextInterval, correct: card.correct + 1, wrong: card.wrong } };
  }
  return { ...wordProgress, [wordId]: { ...card, lastSeen: Date.now(), interval: 1, wrong: card.wrong + 1, correct: card.correct } };
};

afterEach(() => { vi.useRealTimers(); setArmForTests(); });

describe('known split, control arm = main byte for byte', () => {
  for (const arm of [0, null]) {
    it(`arm ${arm}: 2000 random answers write the same JSON as main's updateWordSR`, () => {
      setArmForTests('known', arm);
      vi.useFakeTimers();
      let s = 7;
      const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
      const pick = (a) => a[Math.floor(rnd() * a.length)];
      let t = new Date(2026, 10, 20, 9).getTime();
      let b = { odd: { lastSeen: 1, interval: 5, correct: 0, wrong: 0, extra: 'kept' } }; // off-ladder interval, a foreign field
      let m = JSON.parse(JSON.stringify(b));
      for (let k = 0; k < 2000; k++) {
        t += pick([30000, 3600000, 86400000, 5 * 86400000]);
        vi.setSystemTime(t);
        const id = pick(['cat', 'dog', 'sun', 'odd']), ok = rnd() < 0.75;
        const opts = pick([undefined, { firstTry: true }, { firstTry: false }]);
        b = opts ? updateWordSR(b, id, ok, opts) : updateWordSR(b, id, ok);
        m = MAIN_UPDATE(m, id, ok);
        expect(JSON.stringify(b)).toBe(JSON.stringify(m));
      }
    });
  }

  it('arm 1 differs (the guard is live)', () => {
    setArmForTests('known', 1);
    expect(JSON.stringify(updateWordSR({}, 'cat', true, { now: 5 }))).not.toBe(JSON.stringify(MAIN_UPDATE({}, 'cat', true)));
  });
});
