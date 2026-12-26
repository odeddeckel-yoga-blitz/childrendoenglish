// The hub's two page scripts and the note a game leaves ("Played on this device"), run on the real built page in jsdom.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { hubContext } from '../../scripts/hub/context.mjs';
import { homePage } from '../../scripts/hub/home-page.mjs';
import { deletedByDeleteAll } from '../utils/storage';

const ROOT = join(import.meta.dirname, '..', '..');
const src = (f) => readFileSync(join(ROOT, 'public', f), 'utf8');
const run = (f) => window.eval(src(f));  
const DAY = 86400000;
let html;
beforeAll(() => { html = homePage(hubContext(ROOT)); });

const load = (url = '/') => {
  window.history.replaceState(null, '', url);
  const root = document.documentElement;
  for (const a of ['data-back', 'data-grade', 'data-day']) root.removeAttribute(a);
  document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/<script[\s\S]*?<\/script>/g, '');
  delete window.CDE_HUB;
  run('games/fit.js'); run('hub-first.js'); run('hub.js');
};
const row = () => [...document.querySelectorAll('#back-r a')].map((a) => [a.querySelector('small').textContent, a.querySelector('b').textContent, a.getAttribute('href')]);
const played = (o) => localStorage.setItem('cde_played', JSON.stringify(o));
const shown = () => document.documentElement.hasAttribute('data-back');

beforeEach(() => localStorage.clear());
afterEach(() => vi.useRealTimers());

describe('played on this device', () => {
  it('a new visitor sees no row', () => { load(); expect(shown()).toBe(false); expect(row()).toEqual([]); });

  it('continue the last game on its topic, then a game not opened here yet on the same topic', () => {
    played({ 'word-zapper': { t: Date.now() - 1000, n: 2, c: 'animals' }, 'read-it': { t: Date.now() - DAY, n: 1, c: '' } });
    load();
    expect(shown()).toBe(true);
    const r = row();
    expect(r[0]).toEqual(['Continue', 'Word Zapper: Animals', '/games/word-zapper/?topic=animals']);
    expect(r[1][0]).toBe('Try next');
    expect(r[1][1]).toMatch(/: Animals$/);
    expect(r[1][1]).not.toMatch(/Word Zapper|Read It/);
    expect(r[2]).toEqual(['Played', 'Read It!', '/games/read-it/']);
  });

  it('a chosen grade limits what comes next', () => {
    played({ 'sentence-builder': { t: Date.now(), n: 1, c: '' } });
    localStorage.setItem('cde_grade', 'g12');
    load();
    const id = row()[1][2].split('/')[2];
    expect(hubContext(ROOT).games.some((g) => g.id === id)).toBe(true);
    const data = JSON.parse(document.getElementById('back').getAttribute('data-hub'));
    expect(data.games.find((g) => g.i === id).g).toContain('g12');
  });

  it('games older than 30 days, unknown games and broken notes are not shown', () => {
    for (const p of [{ 'read-it': { t: Date.now() - 31 * DAY } }, { 'old-game': { t: Date.now() } }, { 'read-it': null }, [], 'x']) {
      played(p); load(); expect(shown(), JSON.stringify(p)).toBe(false);
    }
    localStorage.setItem('cde_played', '{not json'); load(); expect(shown()).toBe(false);
  });

  it('words practiced in the app: the way back to them, without a name', () => {
    localStorage.setItem('childrendoenglish-players', JSON.stringify({ activePlayerId: 'p1', players: [{ id: 'p1', name: 'Dana' }] }));
    localStorage.setItem('childrendoenglish-player-p1', JSON.stringify({ wordProgress: { cat: {} } }));
    load();
    expect(row()).toEqual([['Words practiced on this device', 'Go on with your words', '/app']]);
    expect(document.getElementById('back').textContent).not.toContain('Dana');
    expect(document.getElementById('fresh').hidden).toBe(true);
  });

  it('Start fresh forgets the games and the grade, and keeps what a player saved in the app', () => {
    played({ 'read-it': { t: Date.now(), n: 1, c: '' } });
    localStorage.setItem('cde_grade', 'g3');
    localStorage.setItem('childrendoenglish-players', '{"players":[]}');
    load();
    document.getElementById('fresh').click();
    expect(shown()).toBe(false);
    expect(localStorage.getItem('cde_played')).toBeNull();
    expect(localStorage.getItem('cde_grade')).toBeNull();
    expect(localStorage.getItem('childrendoenglish-players')).toBe('{"players":[]}');
  });
  it('try next follows how the levels went here, and the language before anything is known', () => {
    const try1 = (fit) => { if (fit) localStorage.setItem('cde_fit', JSON.stringify({ l: fit, s: {}, t: Date.now() })); else localStorage.removeItem('cde_fit'); load(); const id = row()[1][2].split('/')[2]; return JSON.parse(document.getElementById('back').getAttribute('data-hub')).games.find((g) => g.i === id).e; };
    played({ 'category-conveyor': { t: Date.now(), n: 1, c: '' } });
    expect([1, 2, 3, 4, 5].map(try1)).toEqual([1, 2, 3, 4, 5]);
    expect(try1(0)).toBe(2);
    localStorage.setItem('cde_grade', 'g4'); expect(try1(0)).toBe(4);
  });
  it('Start fresh and another grade clear the note about the levels; the same grade again keeps it', () => {
    const fit = () => localStorage.getItem('cde_fit'), set = () => localStorage.setItem('cde_fit', JSON.stringify({ l: 4, s: {}, t: Date.now() }));
    played({ 'read-it': { t: Date.now(), n: 1, c: '' } }); localStorage.setItem('cde_grade', 'g3'); set(); load();
    document.querySelector('#grades [data-g="g3"]').click(); expect(fit()).toBeTruthy();
    document.querySelector('#grades [data-g="g4"]').click(); expect(fit()).toBeNull();
    set(); document.getElementById('fresh').click(); expect(fit()).toBeNull();
  });
  it('Delete All in the app removes both notes', () => {
    expect(deletedByDeleteAll('cde_played')).toBe(true); expect(deletedByDeleteAll('cde_grade')).toBe(true);
  });
});

describe('grade and game of the day', () => {
  const day = () => document.documentElement.getAttribute('data-day');
  const tap = (g) => document.querySelector(`#grades [data-g="${g}"]`).click();
  it('a tap on a grade is remembered; All forgets it and goes back to the page\'s own pick', () => {
    load();
    expect(day()).toBeNull(); // the pick in the HTML stays
    tap('g3');
    expect(localStorage.getItem('cde_grade')).toBe('g3');
    expect(document.documentElement.getAttribute('data-grade')).toBe('g3');
    expect(document.querySelector(`#day .day[data-id="${day()}"] a.btn`).getAttribute('href')).toBe(`/games/${day()}/`);
    expect(document.querySelector('#grades [aria-pressed="true"]').getAttribute('data-g')).toBe('g3');
    load(); expect(document.documentElement.getAttribute('data-grade')).toBe('g3');
    tap(''); expect(localStorage.getItem('cde_grade')).toBeNull(); expect(day()).toBeNull();
  });
  it('one game a day for a grade: the same all day, another one tomorrow', () => {
    localStorage.setItem('cde_grade', 'g4');
    const at = (iso) => { vi.useFakeTimers({ now: new Date(iso), toFake: ['Date'] }); load(); return day(); };
    const morning = at('2027-01-10T06:00:00'), evening = at('2027-01-10T22:30:00'), next = at('2027-01-11T06:00:00');
    expect(evening).toBe(morning); expect(next).not.toBe(morning);
  });
  it('a grade this page does not know is ignored', () => { localStorage.setItem('cde_grade', 'g99'); load(); expect(document.documentElement.hasAttribute('data-grade')).toBe(false); });
});

describe('the note a game leaves (land-beacon.js)', () => {
  // isTrusted is false for a made-up event, so the listener is called directly
  const open = (url, target) => {
    window.history.replaceState(null, '', url);
    const on = {};
    const add = vi.spyOn(window, 'addEventListener').mockImplementation((t, f) => { (on[t] ||= []).push(f); });
    delete window.__cdeLand;
    run('land-beacon.js');
    add.mockRestore();
    for (const f of on.pointerdown || []) f({ isTrusted: true, target: target || document.body });
    return JSON.parse(localStorage.getItem('cde_played') || 'null');
  };
  it('game, time and topic; a second visit counts up', () => {
    localStorage.setItem('cde_internal', '1'); // the owner's own browser counts nothing, but the row works there too
    expect(open('/games/word-memory/?topic=animals')['word-memory']).toMatchObject({ n: 1, c: 'animals' });
    expect(open('/games/word-memory/')['word-memory']).toMatchObject({ n: 2, c: '' });
  });
  it('nothing from a topic page, the index, the Spanish site, or a tap on a link', () => {
    localStorage.setItem('cde_internal', '1');
    expect(open('/games/animals/')).toBeNull();
    expect(open('/games/feelings-words/')).toBeNull();
    expect(open('/games/')).toBeNull();
    expect(open('/games/read-it/?lang=es')).toBeNull();
    const a = document.createElement('a'); a.href = '/'; document.body.appendChild(a);
    expect(open('/games/read-it/', a)).toBeNull();
  });
});

describe('old addresses at "/"', () => {
  it('shared lists, ?lang= and topics are sent on to the app; a normal visit is not', () => {
    const first = src('hub-first.js');
    const goes = (search, hash) => {
      let to = null;
      new Function('window', 'document', 'localStorage', first)({ location: { pathname: '/', search, hash, replace: (u) => { to = u; } } }, { documentElement: {}, getElementById: () => null }, { getItem: () => null });  
      return to;
    };
    expect(goes('', '#words/cat,dog')).toBe('/app#words/cat,dog');
    expect(goes('', '#quiz/image/cat,dog,fish,bird')).toBe('/app#quiz/image/cat,dog,fish,bird');
    expect(goes('?lang=es&utm_source=seo', '')).toBe('/app?lang=es&utm_source=seo');
    expect(goes('?utm_source=seo', '')).toBeNull();
    expect(goes('', '#topics')).toBeNull();
  });
});

describe('what the home page counts (land-beacon.js)', () => {
  const WORDS = ['grade', 'start', 'topic', 'skill', 'learn', 'book', 'battle', 'back', 'fresh'];
  const open = (url) => {
    played({ 'read-it': { t: Date.now(), n: 1, c: '' } });
    localStorage.setItem('cde_seen', new Date().toISOString().slice(0, 10));
    load(url);
    const sent = [];
    Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: (u, b) => { sent.push(...(JSON.parse(b).batch || [])); return true; } });
    const on = [];
    const add = vi.spyOn(document, 'addEventListener').mockImplementation((t, f) => { if (t === 'click') on.push(f); });
    delete window.__cdeLand;
    run('land-beacon.js');
    add.mockRestore();
    return { sent, tap: (el) => { for (const f of on) f({ target: el, isTrusted: true }); } };
  };
  const mine = (sent) => sent.filter((x) => x.e === 'hub' || x.e === 'spot');
  it('nine fixed words, once each per page view; the game of the day goes under its old name', () => {
    const { sent, tap } = open('/');
    for (const w of WORDS) { const el = document.querySelector(`[data-h="${w}"]`); const b = el.matches('a,button') ? el : el.querySelector('a,button'); tap(b); tap(b); }
    tap(document.querySelector('.day.main .btn'));
    const id = document.querySelector('.day.main').dataset.id;
    expect(mine(sent)).toEqual([...WORDS.map((i) => ({ e: 'hub', i })), { e: 'spot', i: `g_${id}` }]);
  });
  it('the page has no other word, a tap beside a button counts nothing, and other pages count none of it', () => {
    const { sent, tap } = open('/');
    expect(new Set([...document.querySelectorAll('[data-h]')].map((e) => e.dataset.h))).toEqual(new Set([...WORDS, 'day']));
    tap(document.querySelector('h1')); tap(document.getElementById('topics'));
    expect(mine(sent)).toEqual([]);
    const other = open('/games/animals/');
    other.tap(document.querySelector('[data-h="topic"] a'));
    expect(mine(other.sent)).toEqual([]);
  });
});
