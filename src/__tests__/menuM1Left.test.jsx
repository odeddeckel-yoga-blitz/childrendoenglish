// B1 diagnostic (12-12): onb m1_left = the tab hid while a brand-new player's first menu view still had no tap.
import { render, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import Menu from '../components/Menu';
import { sendLearn } from '../utils/learnBeacon';

vi.mock('../utils/learnBeacon', () => ({ sendLearn: vi.fn(), sendLearnBatch: vi.fn() }));

const NEW = { totalQuizzes: 0, badges: [], wordProgress: {}, dailyGoal: { date: '2026-12-12', wordsReviewed: 0 }, currentStreak: 0, longestStreak: 0 };
const props = (stats) => ({
  stats, darkMode: false, soundEnabled: true, lang: 'en', activePlayer: { id: '1', name: 'Alex', avatar: '🦊', canRead: true },
  playerCount: 1, showInstallBanner: false, onInstall: vi.fn(), onDismissInstall: vi.fn(), onNavigate: vi.fn(), onQuickStart: vi.fn(),
  onToggleDark: vi.fn(), onToggleSound: vi.fn(), onOpenProfilePicker: vi.fn(),
});
const onb = () => sendLearn.mock.calls.filter(([e]) => e === 'onb').map(([, i]) => i);
const vis = Object.getOwnPropertyDescriptor(Document.prototype, 'visibilityState');
let state = 'visible';
const hide = () => { state = 'hidden'; document.dispatchEvent(new Event('visibilitychange')); state = 'visible'; };

describe('onb m1_left', () => {
  beforeEach(() => {
    sessionStorage.clear(); sendLearn.mockClear(); state = 'visible';
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  });
  afterEach(() => { delete document.visibilityState; if (vis) Object.defineProperty(Document.prototype, 'visibilityState', vis); });

  it('a new player who leaves the tab from the first menu view, no tap: m1_left once', () => {
    const { unmount } = render(<Menu {...props(NEW)} />);
    hide(); hide();
    expect(onb()).toEqual(['m1_view', 'm1_left']);
    unmount();
  });
  it('no m1_left after a first menu tap, and none for a returning player', () => {
    const { container, unmount } = render(<Menu {...props(NEW)} />);
    const tap = container.querySelector('[data-m1]');
    expect(tap).not.toBeNull();
    fireEvent.click(tap);
    hide();
    expect(onb()).not.toContain('m1_left');
    unmount();
    sessionStorage.clear(); sendLearn.mockClear();
    const r = render(<Menu {...props({ ...NEW, totalQuizzes: 3 })} />);
    hide();
    expect(onb()).toEqual([]);
    r.unmount();
  });
});
