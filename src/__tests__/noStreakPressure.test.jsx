// B4a (12-12): kids' rule = no loss-framed streak reminder, no install nag on the child's menu.
import { render, screen, renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import App from '../App';
import Menu from '../components/Menu';
import ParentDashboard from '../components/ParentDashboard';
import useInstallPrompt from '../hooks/useInstallPrompt';

const today = new Date().toISOString().slice(0, 10);
const menuProps = {
  stats: { totalQuizzes: 5, badges: [], wordProgress: {}, currentStreak: 4, longestStreak: 4, dailyGoal: { date: today, wordsReviewed: 1 } },
  darkMode: false, soundEnabled: true, lang: 'en',
  activePlayer: { id: '1', name: 'Alex', avatar: '🦊', canRead: true },
  playerCount: 1, onNavigate: vi.fn(), onToggleDark: vi.fn(), onToggleSound: vi.fn(), onOpenProfilePicker: vi.fn(),
};

afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });

describe('no streak pressure for kids', () => {
  it('app start with a stored streak and reminders enabled never fires a Notification', async () => {
    const Ctor = vi.fn();
    Ctor.permission = 'granted';
    Ctor.requestPermission = vi.fn(async () => 'granted');
    vi.stubGlobal('Notification', Ctor);
    window.Notification = Ctor;
    localStorage.setItem('childrendoenglish-notif-enabled', 'true');
    localStorage.setItem('childrendoenglish-stats', JSON.stringify({ currentStreak: 5, longestStreak: 5, totalQuizzes: 9, dailyGoal: { date: '2000-01-01' } }));
    await act(async () => { render(<App />); });
    expect(Ctor).not.toHaveBeenCalled();
  });

  it('the child menu never renders the install banner, even when asked to', () => {
    render(<Menu {...menuProps} showInstallBanner isIOS={false} onInstall={vi.fn()} onDismissInstall={vi.fn()} />);
    expect(screen.queryByLabelText(/dismiss/i)).toBeNull();
    expect(screen.queryByText('Install')).toBeNull();
  });

  it('the parent dashboard has no streak-reminder toggle and shows the install banner only for grown-ups', () => {
    vi.stubGlobal('Notification', { permission: 'default', requestPermission: vi.fn() });
    const props = { players: [], lang: 'en', onBack: vi.fn(), onInstall: vi.fn(), onDismissInstall: vi.fn() };
    const { rerender } = render(<ParentDashboard {...props} />);
    expect(screen.queryByText(/reminder/i)).toBeNull();
    expect(screen.queryByText('Install')).toBeNull();
    rerender(<ParentDashboard {...props} showInstallBanner />);
    expect(screen.getByText('Install')).toBeInTheDocument();
  });

  it('install prompt is armed only on the parent dashboard, not on the menu', () => {
    const { result, rerender } = renderHook((p) => useInstallPrompt(p), { initialProps: { gameState: 'menu', totalQuizzes: 5 } });
    expect(result.current.showInstallBanner).toBe(false);
    Object.defineProperty(window.navigator, 'platform', { value: 'iPhone', configurable: true });
    Object.defineProperty(window.navigator, 'userAgent', { value: 'iPhone', configurable: true });
    rerender({ gameState: 'menu', totalQuizzes: 5 });
    expect(result.current.showInstallBanner).toBe(false);
  });
});
