// The hub's two page scripts and the note a game leaves ("Played on this device"), run on the real built page in jsdom.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { hubContext } from '../../scripts/hub/context.mjs';
import { hubData } from '../../scripts/hub/home.mjs';
import { byPlays } from '../../scripts/hub/rank.mjs';
import { homePage } from '../../scripts/hub/home-page.mjs';
import { deletedByDeleteAll } from '../utils/storage';

const ctx = hubContext(join(import.meta.dirname, '..', '..'));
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
  // the scripts the page brings, in its order; hub.js is the deferred one
  for (const [, f] of html.slice(html.indexOf('<body>')).matchAll(/<script src="\/((?:games\/|word-mem|hub-)[^"]*)"><\/script>/g)) run(f);
  run('hub.js');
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
    expect(r).toHaveLength(2);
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

  const go = (o) => localStorage.setItem('cde_go', JSON.stringify({ '': o }));
  const at = (l, more = {}) => ({ l, d: [], t: Date.now(), ...more });
  const player = (cards) => { localStorage.setItem('childrendoenglish-players', JSON.stringify({ activePlayerId: 'p1', players: [{ id: 'p1', name: 'Dana' }] })); localStorage.setItem('childrendoenglish-player-p1', JSON.stringify({ wordProgress: cards })); };
  it('Continue names the place and leads there: topic and level, also a topic chosen inside the game', () => {
    const first = () => { load(); return row()[0]; };
    played({ opposites: { t: Date.now() - 5000, n: 1, c: '' } });
    go({ opposites: { '': at(2) } }); expect(first()).toEqual(['Continue', 'Opposites, level 3', '/games/opposites/']);
    go({ opposites: { '': at(0) } }); expect(first()[1]).toBe('Opposites');
    go({ opposites: { '': at(2, { t: Date.now() - 31 * DAY }) } }); expect(first()[1]).toBe('Opposites, level 2');
    played({ 'word-memory': { t: Date.now() - 5000, n: 1, c: '' } });
    go({ 'word-memory': { food: at(1), animals: at(2, { t: Date.now() - DAY }) } }); expect(first()).toEqual(['Continue', 'Word Memory: Food, level 2', '/games/word-memory/?topic=food']);
    go({ 'word-memory': { '': at(1) } }); expect(first()).toEqual(['Continue', 'Word Memory, level 2', '/games/word-memory/?topic=mixed']);
    go({ 'word-memory': { food: at(3, { f: 1 }) } }); expect(first()[1]).toBe('Word Memory: Food');   // free play has no level
    // opened for food today without finishing a level there: food, not the topic of last week
    played({ 'word-memory': { t: Date.now(), n: 1, c: 'food' } }); go({ 'word-memory': { animals: at(2, { t: Date.now() - DAY }) } }); expect(first()[1]).toBe('Word Memory: Food');
    played({ 'letter-twins': { t: Date.now() - 5000, n: 1, c: '' } }); go({ 'letter-twins': { sounds: at(1) } }); expect(first()).toEqual(['Continue', 'Letter Twins, level 2', '/games/letter-twins/?track=sounds']);
    for (const bad of ['{no', '[]', '{"":{"letter-twins":7}}']) { localStorage.setItem('cde_go', bad); expect(first()[1], bad).toBe('Letter Twins'); }
  });
  it('Hebrew: name, topic and level as text, no code in it', () => {
    const he = hubData(byPlays(ctx.games, ctx.snap), { ...ctx, lang: 'he' }), box = () => document.getElementById('back');
    played({ 'word-memory': { t: Date.now() - 5000, n: 1, c: '' } }); go({ 'word-memory': { food: at(1) } });
    player({ cat: { lastSeen: Date.now() - 4 * DAY, interval: 3, wrong: 0 } });
    const was = html; html = html.replace(/data-hub='[^']*'/, () => `data-hub='${JSON.stringify(he).replace(/&/g, '&amp;').replace(/'/g, '&#39;')}'`);
    try { load(); } finally { html = was; }
    expect(row()[0]).toEqual(['מילים שתורגלו במכשיר הזה', 'מילים לחזרה היום (1)', '/app?review=1&lang=he']);
    expect(row()[1]).toEqual(['ממשיכים', 'Word Memory: אוכל, שלב 2', '/games/word-memory/?topic=food&lang=he']); expect(box().textContent).not.toMatch(/[<{]/);
  });
  it('the six games that keep their own level and round are named too', () => {
    for (const [id, key, free] of [['robot-chef', 'cde_rc', { free: true }], ['three-blue-cats', 'cde_tbc', { free: true }], ['treasure-map', 'cde_tm', { free: true }], ['who-is-it', 'cde_wi', { free: 'ask' }], ['word-in-the-wall', 'cde_witw', { run: true }], ['letter-trail', 'cde_letter_trail', { free: true }]]) {
      localStorage.clear(); played({ [id]: { t: Date.now(), n: 1, c: '' } });
      const name = (o) => { localStorage.setItem(key, JSON.stringify(o)); load(); return row()[0][1]; };
      expect(name({ lvl: 3 }), id).toMatch(/, level 4$/); expect(name({ lvl: 0 }), id).not.toMatch(/level/); expect(name({ lvl: 3, ...free }), id).not.toMatch(/level/);
    }
  });
  it('words whose day has come lead, then the last game, then one new game; never more than three', () => {
    played({ opposites: { t: Date.now(), n: 1, c: '' }, 'read-it': { t: Date.now() - DAY, n: 1, c: '' } });
    player({ cat: { lastSeen: Date.now() - 4 * DAY, interval: 3, wrong: 0 }, dog: { lastSeen: Date.now() - DAY, interval: 7, wrong: 0 } }); load();
    expect(row()[0]).toEqual(['Words practiced on this device', 'Words to review today (1)', '/app?review=1']);
    expect(row().map((r) => r[0]).slice(1)).toEqual(['Continue', 'Try next']);
    player({ cat: { lastSeen: Date.now(), interval: 3, wrong: 0 } }); load();
    expect(row().map((r) => r[0])).toEqual(['Continue', 'Try next', 'Words practiced on this device']); expect(row()[2][1]).toBe('Go on with your words');
  });
  it('Start fresh clears the place in every game; dishes, treasures and words collected there stay', () => {
    played({ opposites: { t: Date.now(), n: 1, c: '' } }); go({ opposites: { '': at(2) } });
    localStorage.setItem('cde_rc', JSON.stringify({ lvl: 4, round: 2, done: [0, 1], free: true, shelf: ['x'], snd: false }));
    localStorage.setItem('cde_tm', JSON.stringify({ lvl: 2, rd: 1, done: [0], found: ['key'] })); localStorage.setItem('cde_wi', '{no');
    localStorage.setItem('cde_letter_trail', JSON.stringify({ lvl: 3, round: 2, done: [0, 1, 2], snd: true, known: 'cad', shaky: 'd', day: 20270101 }));
    load(); document.getElementById('fresh').click();
    expect(localStorage.getItem('cde_go')).toBeNull();
    expect(JSON.parse(localStorage.getItem('cde_rc'))).toEqual({ lvl: 0, round: 0, done: [], free: false, shelf: ['x'], snd: false });
    expect(JSON.parse(localStorage.getItem('cde_tm'))).toEqual({ lvl: 0, rd: 0, done: [], found: ['key'] });
    expect(JSON.parse(localStorage.getItem('cde_letter_trail'))).toEqual({ lvl: 0, round: 0, done: [], snd: true, known: 'cad', shaky: 'd', day: 20270101 });   // the letters learnt stay
  });
  it('words practiced in the app: the way back to them, without a name', () => {
    localStorage.setItem('childrendoenglish-players', JSON.stringify({ activePlayerId: 'p1', players: [{ id: 'p1', name: 'Dana' }] }));
    localStorage.setItem('childrendoenglish-player-p1', JSON.stringify({ wordProgress: { cat: { lastSeen: Date.now(), interval: 3, wrong: 0 } } }));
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
