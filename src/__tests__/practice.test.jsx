// "Learn words" from the hub: /app?practice=<topic|mix> → five questions, no create-player step, missed words come back.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, waitFor, cleanup } from '@testing-library/react';
import { WORDS } from '../data/words';
import { pickPractice, practiceTopic, PRACTICE_LEN, MISSED_MAX } from '../utils/practice';
import { loadPlayerRegistry, loadStats } from '../utils/storage';

vi.mock('../utils/images', async (orig) => ({ ...(await orig()), preloadImages: async (w, p) => { p?.(1); return { missing: [] }; } }));

const DAY = 86400000, NOW = 1_800_000_000_000;
const animals = WORDS.filter((w) => w.category === 'animals');
const ids = (a) => a.map((w) => w.id);
const miss = (ago) => ({ lastSeen: NOW - ago, interval: 1, correct: 0, wrong: 1 });
const ok = (ago, interval = 7) => ({ lastSeen: NOW - ago, interval, correct: 2, wrong: 0 });

describe('the five words', () => {
  it('practice links: a topic, mix, anything else is ignored', () => {
    expect(practiceTopic('?practice=animals&lang=he')).toBe('animals');
    expect(practiceTopic('?practice=mix')).toBe('mix');
    for (const q of ['', '?practice=', '?practice=cars', '?topic=animals']) expect(practiceTopic(q)).toBeNull();
  });
  it('new child: five beginner words of the topic, no repeats', () => {
    const r = pickPractice('animals', {}, { now: NOW });
    expect(new Set(ids(r)).size).toBe(PRACTICE_LEN);
    expect(r.every((w) => w.category === 'animals' && w.level === 'beginner')).toBe(true);
  });
  it('words missed last time come back, newest first, at most three, and never as the first question', () => {
    const wp = { cat: miss(60000), dog: miss(50000), cow: miss(40000), duck: miss(30000) };
    for (let i = 0; i < 20; i++) {
      const r = ids(pickPractice('animals', wp, { now: NOW }));
      expect(r.filter((x) => wp[x])).toEqual(['duck', 'cow', 'dog']);
      expect(wp[r[0]]).toBeUndefined();
    }
    expect(MISSED_MAX).toBe(3);
  });
  it('the next round brings the missed words again and other words instead of the ones just answered right', () => {
    const played = ['cat', 'dog', 'cow', 'duck', 'pig'];
    const wp = { cat: miss(1000), ...Object.fromEntries(played.slice(1).map((id) => [id, ok(1000, 3)])) };
    const r = ids(pickPractice('animals', wp, { now: NOW, skip: played }));
    expect(r).toContain('cat');
    for (const id of played.slice(1)) expect(r).not.toContain(id);
  });
  it('words whose day has come go before new ones; a topic that is all known still gives five', () => {
    const wp = { lion: ok(8 * DAY), tiger: ok(DAY) };
    const r = ids(pickPractice('animals', wp, { now: NOW }));
    expect(r[0]).toBe('lion'); expect(r).not.toContain('tiger');
    const all = Object.fromEntries(animals.map((w) => [w.id, ok(DAY)]));
    expect(pickPractice('animals', all, { now: NOW, skip: ids(animals).slice(0, 5) })).toHaveLength(5);
  });
});

describe('in the app', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });
  const open = async (url) => {
    window.history.replaceState(null, '', url);
    vi.resetModules();
    const { default: App } = await import('../App');
    return render(<App />);
  };
  const view = () => document.documentElement.getAttribute('data-view');

  it('a first visit goes straight into the quiz: no name, no picture to choose', async () => {
    const seen = [];
    const obs = new MutationObserver(() => seen.push(view()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-view'] });
    await open('/app?practice=animals');
    await waitFor(() => expect(view()).toBe('audioQuiz'), { timeout: 8000 });
    obs.disconnect();
    expect(seen).not.toContain('playerCreate');
    expect(seen).not.toContain('landing');
    const reg = loadPlayerRegistry();
    expect(reg.players).toHaveLength(1);
    expect(reg.players[0]).toMatchObject({ autoName: true, avatar: '' });
  }, 15000);

  it('the Hebrew link opens it in Hebrew', async () => {
    await open('/app?practice=food&lang=he');
    await waitFor(() => expect(view()).toBe('audioQuiz'), { timeout: 8000 });
    expect(document.documentElement.dir).toBe('rtl');
    expect(loadStats(loadPlayerRegistry().activePlayerId).uiLanguage).toBe('he');
  }, 15000);

  it('a child who is already here keeps the record; nobody is added', async () => {
    localStorage.setItem('childrendoenglish-players', JSON.stringify({ schemaVersion: 2, activePlayerId: 'p1', players: [{ id: 'p1', name: 'Dana', avatar: '', canRead: true, createdAt: '2026-10-01' }] }));
    localStorage.setItem('childrendoenglish-player-p1', JSON.stringify({ hasSeenOnboarding: true, totalQuizzes: 4, wordProgress: { cat: { lastSeen: Date.now() - 1000, interval: 1, correct: 0, wrong: 1 } }, unlockedLevels: ['beginner'], badges: [], bestScores: {}, quizHistory: [], uiLanguage: 'en' }));
    await open('/app?practice=animals');
    await waitFor(() => expect(view()).toBe('audioQuiz'), { timeout: 8000 });
    expect(loadPlayerRegistry().players.map((p) => p.id)).toEqual(['p1']);
    expect(loadStats('p1').wordProgress.cat).toBeTruthy();
  }, 15000);

  it('/app without a player shows the landing at /app; "/" is no address of the app any more', async () => {
    await open('/app');
    await waitFor(() => expect(view()).toBe('landing'));
    expect(window.location.pathname).toBe('/app');
  }, 15000);
});
