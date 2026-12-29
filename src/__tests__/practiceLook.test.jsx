// The look of a practice round opened from the hub (components/PracticeLook.jsx, src/practice.css): only there, all of it there.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, waitFor, cleanup, fireEvent, act } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { FACES } from '../../scripts/hub/fonts.mjs';
import { loadPlayerRegistry, loadStats } from '../utils/storage';

vi.mock('../utils/images', async (orig) => ({ ...(await orig()), preloadImages: async (w, p) => { p?.(1); return { missing: [] }; } }));

const css = readFileSync('src/practice.css', 'utf8');
/** Selectors that could reach the rest of the app. */
const loose = (text) => {
  const body = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\{[^}]*\}/g, '').replace(/@(media|supports)[^{]*\{/g, '');
  return [...body.matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].split(/,(?![^(]*\))/)).map((s) => s.trim()).filter((s) => s && !/^(\[dir="rtl"\])?\.practice-look\b/.test(s));
};

describe('the style sheet', () => {
  it('touches nothing outside a practice round', () => {
    expect(loose(css)).toEqual([]);
    expect(loose('.practice-look a, .glass { color: red }')).toEqual(['.glass']); // the check can fail
  });
  it('uses the hub\'s faces, letter for letter', () => { expect(css).toContain(FACES); });
  it('the page knows its look before the app has loaded: practice, a player, the language, the night', () => {
    const run = (url, saved = {}, night = false) => {
      const cls = [], head = [], html = { classList: { add: (c) => cls.push(c) } }, u = new URL(url, 'https://x.test');
      const store = { getItem: (k) => saved[k] ?? null };
      new Function('window', 'document', 'localStorage', readFileSync('public/practice-first.js', 'utf8'))(
        { location: { search: u.search, pathname: u.pathname }, matchMedia: () => ({ matches: night }) },
        { documentElement: html, createElement: () => ({}), head: { appendChild: (l) => head.push(l.href.slice(7, -6)) } }, store);
      return { cls, head, dir: html.dir };
    };
    const latin = ['fredoka-latin', 'rubik-latin'], hebrew = ['fredoka-latin', 'fredoka-hebrew', 'rubik-hebrew'];
    const player = { 'childrendoenglish-players': '{"players":[{"id":"a"}]}' };
    expect(run('/app?practice=animals')).toEqual({ cls: ['practice-look'], head: latin });
    expect(run('/app?practice=mix&lang=he')).toEqual({ cls: ['practice-look', 'wait-nav'], head: hebrew, dir: 'rtl' });
    for (const u of ['/app', '/app?topic=animals', '/app?practice=']) expect(run(u)).toEqual({ cls: [], head: latin }); // the start page itself
    expect(run('/app', player).cls).toEqual(['wait']); // no start page for a child who has a player
    expect(run('/new-player').cls).toEqual(['wait']);
    expect(run('/app?lang=he')).toEqual({ cls: ['wait', 'wait-nav'], head: hebrew, dir: 'rtl' });
    expect(run('/app', { ...player, cde_lang: 'he' })).toEqual({ cls: ['wait', 'wait-nav'], head: hebrew, dir: 'rtl' });
    expect(run('/app', { 'childrendoenglish-stats': '{"uiLanguage":"es"}' }).cls).toEqual(['wait', 'wait-nav']);
    expect(run('/app', {}, true).cls).toEqual(['dark']);
    expect(run('/app', { 'childrendoenglish-dark': 'false' }, true).cls).toEqual([]);
    expect(run('/app', { 'childrendoenglish-dark': 'true' }).cls).toEqual(['dark']);
    expect(readFileSync('index.html', 'utf8')).toMatch(/<script src="\/practice-first\.js"><\/script>[\s\S]*<div data-shell/);
  });
});

describe('a round', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); document.documentElement.className = ''; });
  afterEach(() => vi.useRealTimers());
  const open = async (url) => {
    window.history.replaceState(null, '', url);
    vi.resetModules();
    const { default: App } = await import('../App');
    return render(<App />);
  };
  const look = () => document.documentElement.classList.contains('practice-look');
  const view = () => document.documentElement.getAttribute('data-view');
  const asked = () => document.querySelector('[data-testid="audio-word"]').textContent;

  it('question, a wrong answer, the end: the new look, the right word said calmly, the answer kept', async () => {
    const r = await open('/app?practice=animals');
    await waitFor(() => expect(document.querySelectorAll('[data-option]')).toHaveLength(4), { timeout: 8000 });
    expect(look()).toBe(true);
    expect(document.querySelector('.pl-q')).toBeTruthy();
    for (let i = 0; i < 5; i++) {
      const word = asked();
      const opts = [...document.querySelectorAll('[data-option]')];
      const right = opts.find((o) => o.getAttribute('aria-label') === word), wrong = opts.find((o) => o !== right);
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      fireEvent.click(i === 0 ? wrong : right);
      if (i === 0) {
        const help = document.querySelector('[data-testid="miss-help"]');
        expect(help.textContent).toBe(`The word is ${word}`);
        expect(right.dataset.state).toBe('right'); expect(wrong.dataset.state).toBe('wrong');
        expect(document.querySelector('.pl-q').textContent).not.toMatch(/wrong/i);
      }
      await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
      vi.useRealTimers();
    }
    await waitFor(() => expect(view()).toBe('finished'));
    expect(look()).toBe(true);
    await waitFor(() => expect(document.querySelectorAll('.pl-star.on')).toHaveLength(4));
    expect(document.querySelectorAll('.pl-words li')).toHaveLength(5);
    expect(document.querySelectorAll('.pl-words .again')).toHaveLength(1);
    expect(document.querySelectorAll('[data-kdm-primary]')).toHaveLength(1);
    expect(document.querySelectorAll('.pl-more > *').length).toBeLessThanOrEqual(3);
    expect(document.querySelector('.pl-all').getAttribute('href')).toBe('/games/');
    expect(r.getByTestId('practice-games').getAttribute('href')).toBe('/games/animals/');
    const wp = loadStats(loadPlayerRegistry().activePlayerId).wordProgress;
    expect(Object.values(wp).filter((c) => c.wrong)).toHaveLength(1);
    // the next five: still the new look
    fireEvent.click(document.querySelector('[data-kdm-primary]'));
    await waitFor(() => expect(view()).toBe('audioQuiz'), { timeout: 8000 });
    expect(look()).toBe(true);
  }, 30000);

  it('the rest of the app keeps its own look', async () => {
    await open('/app');
    await waitFor(() => expect(view()).toBe('landing'));
    expect(look()).toBe(false);
    cleanup();
    await open('/new-player?topic=animals');
    await waitFor(() => expect(view()).toBe('playerCreate'));
    expect(look()).toBe(false);
  }, 15000);

  it('leaving a round for the menu takes the look off', async () => {
    const r = await open('/app?practice=animals');
    await waitFor(() => expect(view()).toBe('audioQuiz'), { timeout: 8000 });
    fireEvent.click(await r.findByLabelText('Quit quiz'));
    fireEvent.click(await r.findByText('End Quiz'));
    await waitFor(() => expect(view()).toBe('finished'));
    expect(look()).toBe(true);
    act(() => { window.history.pushState({ gameState: 'menu' }, '', '/app'); window.dispatchEvent(new PopStateEvent('popstate', { state: { gameState: 'menu' } })); });
    await waitFor(() => expect(view()).toBe('menu'));
    expect(look()).toBe(false);
  }, 20000);
});
