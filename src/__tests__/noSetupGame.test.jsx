import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { noSetupOn, noSetupHref, NOSETUP_ON } from '../utils/noSetupGame';
import { STARTER_IDS } from '../utils/learningCycle';
import { WORDS } from '../data/words';
import LandingPage from '../components/LandingPage';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

describe('no-setup first game (dark)', () => {
  it('ships off: no flag, no param, nothing shown', () => {
    expect(NOSETUP_ON).toBe(false);
    expect(noSetupOn({ search: '', store: mem() })).toBe(false);
    expect(noSetupOn({ search: '?nosetup=0', store: mem() })).toBe(false);
  });
  it('?nosetup=1 previews it and the tab remembers', () => {
    const store = mem();
    expect(noSetupOn({ search: '?nosetup=1', store })).toBe(true);
    expect(noSetupOn({ search: '', store })).toBe(true);
  });
  it('blocked storage never throws', () => {
    const bad = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
    expect(noSetupOn({ search: '', store: bad })).toBe(false);
    expect(noSetupOn({ search: '?nosetup=1', store: bad })).toBe(true);
  });
  it('links Word Zapper with the ten starter words, all real, and the language', () => {
    const u = new URL(noSetupHref('he'), 'https://x.test');
    expect(u.pathname).toBe('/games/word-zapper/');
    expect(u.searchParams.get('words').split(',')).toEqual(STARTER_IDS);
    expect(u.searchParams.get('lang')).toBe('he');
    expect(new URL(noSetupHref('en'), 'https://x.test').searchParams.has('lang')).toBe(false);
    const ids = new Set(WORDS.map((w) => w.id));
    expect(STARTER_IDS.filter((id) => !ids.has(id))).toEqual([]);
  });
  it('the landing shows the door only when on', () => {
    const props = { lang: 'en', onLanguageStart() {}, onPrivacy() {}, onTerms() {}, onOpenSpotlightWord() {} };
    const { unmount } = render(<LandingPage {...props} />);
    expect(screen.queryByTestId('landing-nosetup')).toBeNull();
    unmount();
    sessionStorage.setItem('cde_nosetup_preview', '1');
    render(<LandingPage {...props} />);
    expect(screen.getByTestId('landing-nosetup').getAttribute('href')).toMatch(/^\/games\/word-zapper\/\?words=banana/);
    sessionStorage.removeItem('cde_nosetup_preview');
  });
});
