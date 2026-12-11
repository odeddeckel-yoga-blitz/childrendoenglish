/* The misshelp split ships DARK (12-11): MISSHELP_ARM_ON (src/utils/l1Hint.js) is false, so the arm is never read
 * (no kit_arm_misshelp is stored), no card shows, nothing of the split is sent (no mhd, no mhs, no ~a on l1n_ok /
 * l1n_no) and neither cde_mh_pending nor cde_misshelp_fn is written: a counted device sends exactly main's batch.
 * The launch push flips MISSHELP_ARM_ON to true (and the pin below). On the branch without the flag (9fdcbf25) these
 * fail: the tracker and <MissHelp> read the kit, so a kit arm 1 shows the card and sends mhd / mhs.
 * Tests turn the split on with the DEV-only override window.__cdeArmOn.misshelp (missHelpArm.test / missHelp.test). */
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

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
import { createL1Tracker, MISSHELP_ARM_ON, missHelpOn, missHelpArm, missHelpTreat, MH_PENDING_KEY } from '../utils/l1Hint';
import { setArmForTests, fnKey } from '../utils/visitorArm';
import ImageQuiz from '../components/ImageQuiz';
import TodayRun from '../components/TodayRun';
import MissHelp from '../components/MissHelp';
import L1Hint from '../components/L1Hint';
import { WORDS } from '../data/words';

const ARM_SRC = readFileSync(resolve(import.meta.dirname, '../../public/arm-bit.js'), 'utf8');
const classroom = WORDS.find((w) => w.id === 'classroom');
const others = WORDS.filter((w) => w.id !== 'classroom' && w.hebrewTranslation).slice(0, 8);
const words = [classroom, ...others].map((w) => ({ ...w, _distractors: others.filter((d) => d.id !== w.id).slice(0, 3) }));
const wrongOption = words[0]._distractors[0];
const calls = () => sendLearnBatch.mock.calls.map((c) => c[0]);
const keys = () => Array.from({ length: localStorage.length }, (_, k) => localStorage.key(k)).sort();

// The real kit file (public/arm-bit.js) with this device in arm 1 for misshelp, behind a spy: reading the arm calls it
// and stores kit_arm_misshelp, so "not read" is visible two ways.
let kitSpy;
function realKitArm1() {
  localStorage.setItem('kit_arm_ladder', '0.25'); // the other salts exist on a real device; only misshelp is watched
  delete window.kitArm;
  (0, eval)(ARM_SRC);
  const real = window.kitArm;
  kitSpy = vi.fn((salt) => real(salt));
  kitSpy.stable = real.stable;
  window.kitArm = kitSpy;
  expect(real('ladder')).toBe(0); // the kit itself works here (jsdom: navigator.webdriver is false)
}
const misshelpReads = () => kitSpy.mock.calls.filter(([s]) => s === 'misshelp').length;

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  setArmForTests(); // no forced arm, no cached arm: the kit would be read
  delete window.__cdeArmOn; // no test override: the shipped default decides
});
afterEach(() => { delete window.kitArm; delete window.__cdeArmOn; setArmForTests(); });

describe('the shipped default', () => {
  it('MISSHELP_ARM_ON is false (the launch is its own push: flip it to true there)', () => {
    expect(MISSHELP_ARM_ON).toBe(false);
    expect(missHelpOn()).toBe(false);
  });

  it('off: no arm, even for a device the kit puts in arm 1, and the kit is not asked', () => {
    realKitArm1();
    expect(missHelpArm()).toBeNull();
    expect(missHelpArm({ arm: 1 })).toBeNull();
    expect(missHelpTreat()).toBe(false);
    expect(misshelpReads()).toBe(0);
    expect(localStorage.getItem('kit_arm_misshelp')).toBeNull();
  });

  it('the test override (DEV only) turns it on and off; on, the arm is the kit\'s', () => {
    realKitArm1();
    localStorage.setItem('kit_arm_misshelp', '0.75'); // arm 1
    window.__cdeArmOn = { misshelp: true };
    expect(missHelpOn()).toBe(true);
    expect(missHelpArm()).toBe(1);
    expect(missHelpArm({ on: false })).toBeNull();
    window.__cdeArmOn = { misshelp: false };
    expect(missHelpOn()).toBe(false);
    window.__cdeArmOn = { misshelp: 'yes' }; // only a boolean counts
    expect(missHelpOn()).toBe(false);
  });
});

describe('flag off: the tracker is main\'s', () => {
  it('an injected arm 1 with on:false gives no read, no funnel and no second list', () => {
    const a = createL1Tracker({ classroom: { wrong: 1 } }, 'he', 'image', { on: false, arm: 1 });
    expect(a.onResult(classroom, false)).toEqual({ word: 'classroom', gloss: expect.any(String) });
    expect(a.events).toEqual([{ e: 'l1h', i: 'classroom' }]);
    const b = createL1Tracker({}, 'he', 'image', { on: false, arm: 1 });
    b.onResult(classroom, true); // next encounter of main's repeat miss
    b.onResult(others[0], false);
    expect(b.events).toEqual([{ e: 'l1n_ok', i: 'classroom' }]); // main's plain l1n, no ~a
    expect([...a.read, ...a.funnel, ...b.read, ...b.funnel]).toEqual([]);
    expect(keys()).toEqual(['cde_l1h_pending']);
  });

  it('on:true with the same injected arm 1 is the split (the switch above is the flag, nothing else)', () => {
    const a = createL1Tracker({}, 'en', 'image', { on: true, arm: 1 });
    a.onResult(classroom, false);
    expect(a.read).toEqual([{ e: 'mhs', i: 'image~1' }]);
    expect(a.funnel).toEqual([{ e: 'mhd', i: 'miss~1' }]);
  });

  it('default (no injection) with the real kit at arm 1: the kit is not read, nothing but main\'s list is stored', () => {
    realKitArm1();
    const a = createL1Tracker({ classroom: { wrong: 1 } }, 'he', 'image');
    a.onResult(classroom, false);
    const b = createL1Tracker({}, 'he', 'word');
    b.onResult(classroom, false);
    expect(b.events).toEqual([{ e: 'l1n_no', i: 'classroom' }]); // main's plain l1n, no ~a
    expect([...a.read, ...a.funnel, ...b.read, ...b.funnel]).toEqual([]);
    expect(misshelpReads()).toBe(0);
    expect(keys()).toEqual(['cde_l1h_pending', 'kit_arm_ladder']);
  });
});

describe('flag off: the quizzes are main\'s on a device the kit puts in arm 1', () => {
  it('<MissHelp> renders main\'s <L1Hint> markup exactly', () => {
    realKitArm1();
    for (const [hint, lang] of [[{ word: 'classroom', gloss: 'כיתה' }, 'he'], [null, 'en']]) {
      const a = render(<L1Hint hint={hint} lang={lang} />);
      const main = a.container.innerHTML;
      a.unmount();
      const b = render(<MissHelp word={classroom} hint={hint} lang={lang} />);
      expect(b.container.innerHTML).toBe(main);
      b.unmount();
    }
    expect(misshelpReads()).toBe(0);
  });

  it('a he repeat miss: main\'s gloss line, no card; the quiz sends exactly main\'s batch; no split keys', () => {
    realKitArm1();
    const { unmount } = render(<ImageQuiz words={words} lang="he" wordProgress={{ classroom: { wrong: 1 } }} soundEnabled onToggleSound={vi.fn()} onComplete={vi.fn()} onQuit={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: wrongOption.word }));
    expect(screen.queryByTestId('miss-help')).toBeNull();
    expect(screen.getByTestId('l1-hint').className).toContain('mt-8'); // main's standalone line
    unmount();
    expect(calls()).toEqual([[{ e: 'l1h', i: 'classroom' }]]);
    expect(misshelpReads()).toBe(0);
    expect(localStorage.getItem('kit_arm_misshelp')).toBeNull();
    expect(localStorage.getItem(MH_PENDING_KEY)).toBeNull();
    expect(localStorage.getItem(fnKey('misshelp'))).toBeNull();
  });

  it('Today hear probe: main\'s word line after a miss, no card', () => {
    realKitArm1();
    render(<TodayRun words={words.slice(0, 3)} stats={{ wordProgress: { classroom: { correct: 2, wrong: 1 } } }} lang="en" canRead onComplete={vi.fn()} onBack={vi.fn()} />);
    const wrongBtn = [...document.querySelectorAll('button[data-word]')].find((b) => b.dataset.word !== classroom.id);
    fireEvent.click(wrongBtn);
    expect(screen.queryByTestId('miss-help')).toBeNull();
    expect(screen.getAllByText('classroom', { exact: true })).toHaveLength(1);
    expect(misshelpReads()).toBe(0);
  });
});
