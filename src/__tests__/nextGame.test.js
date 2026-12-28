// The way on from every game (public/games/next-game.js + end-card.js): the next game always exists, is another game, has the
// same topic and is not repeated in a visit; a pause holds the clock and the sound in every game; the quiet offer comes after two
// levels and never covers or takes a tap; stuck twice = an easier game. On the old end card (three fixed circles) all of this fails.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import { GAME_TOPICS } from '../data/gameTopics.js';
import { SPOTLIGHT_GAMES, HUB_ONLY_GAMES } from '../data/arcadeGames.js';
import { CATEGORIES } from '../data/words.js';
import { render as renderTopics } from '../../scripts/gen-game-topics.mjs';
import { GE_GAMES, GE_ITEMS } from '../../api/land.js';
import { openGame, closeGame, gameIds, read, tick } from './helpers/gamePage.js';

const LISTED = [...SPOTLIGHT_GAMES, ...HUB_ONLY_GAMES];
vi.setConfig({ testTimeout: 90000 });   // minutes of play on a fake clock: slow on a busy machine
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] }); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('which game comes next', () => {
  it('knows every listed game by its name, and the games read a fresh copy of the topic table', () => {
    openGame('opposites');
    const G = window.CDE_WAY.GAMES;
    for (const g of LISTED) expect(G[g.id]?.n, g.id).toBe(g.name);
    for (const id of Object.keys(G)) expect(fs.existsSync(`public${G[id].p}.webp`), id).toBe(true);
    expect(read('game-topics.js')).toBe(renderTopics());
    for (const [id, ts] of Object.entries(GAME_TOPICS)) { expect(G[id], id).toBeTruthy(); for (const t of ts) expect(CATEGORIES, `${id} ${t}`).toContain(t); }
    for (const g of Object.values(G)) for (const l of ['en', 'he', 'es']) expect(g[l], `${g.n} ${l}`).toBeTruthy();
  });

  it('in Hebrew every English word of a card is marked as English, in every game that can come next', () => {
    openGame('opposites', '?lang=he');
    const W = window.CDE_WAY; let marked = 0;
    for (const id of Object.keys(W.GAMES)) for (const kind of ['next', 'other']) {
      const { box } = W.gameCard({ id, topic: '' }, kind), why = box.querySelector('.cde-why'); expect(why.textContent, id).toBe(W.GAMES[id].he);
      for (const b of box.querySelectorAll('[lang="en"]')) { if (b.closest('.cde-why')) marked++; expect(b.getAttribute('dir'), id).toBe('ltr'); b.remove(); }
      expect(box.textContent, id).not.toMatch(/[A-Za-z]/);
    }
    expect(marked).toBeGreaterThan(3);
  });

  it('from every game, with every topic: another game, with that topic when one exists, nothing twice in a visit', () => {
    openGame('opposites');
    const W = window.CDE_WAY, ids = Object.keys(W.GAMES);
    for (const from of ids) for (const topic of ['', ...W.topicsOf(from)]) {
      const can = ids.filter((x) => x !== from && (!topic || W.topicsOf(x).includes(topic)));
      const visit = [from];
      for (let i = 0; i < (can.length || ids.length - 1); i++) {
        const p = W.next(from, { topic, visit });
        expect(W.GAMES[p.id], `${from} ${topic}`).toBeTruthy();
        expect(p.id).not.toBe(from);
        expect(visit, `${from} ${topic}: repeat`).not.toContain(p.id);
        if (topic && can.length) { expect(p.topic).toBe(topic); expect(W.topicsOf(p.id)).toContain(topic); expect(W.href(p.id, topic)).toContain(`topic=${topic}`); }
        visit.push(p.id);
      }
      const again = W.next(from, { topic, visit });   // everything was played: the one from longest ago, never this one
      expect(again.id).not.toBe(from);
      expect(again.id).toBe(visit[1]);
    }
  });

  it('a child in a chain of next games sees new games all the way', () => {
    openGame('opposites');
    const W = window.CDE_WAY, seen = ['word-zapper'];
    const all = Object.keys(W.GAMES).length;
    for (let i = 1; i < all; i++) seen.push(W.next(seen[seen.length - 1], { topic: '', visit: seen }).id);
    expect(new Set(seen).size).toBe(all);
  });

  it('easier means easier', () => {
    openGame('opposites');
    const W = window.CDE_WAY;
    for (const from of Object.keys(W.GAMES)) for (const topic of ['', ...W.topicsOf(from)]) {
      const p = W.next(from, { easier: true, topic, visit: [from] });
      if (p.easier) expect(W.GAMES[p.id].e).toBeLessThan(W.GAMES[from].e);
      else expect(Object.values(W.GAMES).some((g) => g.e < W.GAMES[from].e), from).toBe(false);
    }
  });

  it('the visit is remembered on the device only', async () => {
    const sent = vi.fn(); vi.stubGlobal('fetch', sent);
    const g = openGame('opposites'); g.start(); await tick();
    expect(JSON.parse(sessionStorage.getItem('cde_visit_games'))).toEqual(['opposites']);
    expect(sent).not.toHaveBeenCalled();
  });
});

describe('end card', () => {
  const end = (o) => { const b = document.getElementById('againBtn'); window.CDE_END({ game: 'word-zapper', again: b, ...o }); return document.querySelector('.cde-end'); };
  it('good run: the same topic in another game with its line, then play again, more of the topic, all games', async () => {
    const g = openGame('word-zapper', '?topic=animals'); g.start(); await tick();
    const w = end({ good: true }), first = w.querySelector('[data-kdm-primary]');
    expect(w.querySelectorAll('[data-kdm-primary]')).toHaveLength(1);
    expect(first.getAttribute('href')).toMatch(/^\/games\/(?!word-zapper)[a-z-]+\/\?topic=animals$/);
    expect(w.textContent).toContain('the same topic, a new game');
    const order = [first, document.getElementById('againBtn'), w.querySelector('a[href="/games/animals/"]'), w.querySelector('a[href="/games/"]')];
    order.reduce((a, b) => { expect(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy(); return b; });
  });
  it('poor run: play again first; a second poor run: an easier game first', async () => {
    const g = openGame('word-zapper'); g.start(); await tick();
    expect(end({ good: false }).querySelector('[data-kdm-primary]').id).toBe('againBtn');
    const w = end({ good: false }), p = w.querySelector('[data-kdm-primary]');
    expect(p.getAttribute('href')).toMatch(/^\/games\//);
    expect(w.textContent).toContain('an easier game');
  });
  it('a child on the app word path goes back to the words, no other game', async () => {
    localStorage.setItem('childrendoenglish-players', JSON.stringify({ activePlayerId: 'p1', players: [{ id: 'p1', name: 'Kid' }] }));
    openGame('word-zapper', '?words=cat,dog,apple,bus&from=ladder');
    const w = end({ good: true });
    expect(w.querySelector('[data-kdm-primary]').getAttribute('href')).toBe('/app');
    expect(w.querySelector('a[href^="/games/"]')).toBeNull();
  });
  it('Hebrew: links stay in Hebrew', async () => {
    const g = openGame('word-memory', '?lang=he&topic=animals'); g.start(); await tick();
    const p = window.CDE_WAY.next('word-memory');
    expect(window.CDE_WAY.href(p.id, p.topic)).toMatch(/lang=he/);
    expect(window.CDE_WAY.wayOut('animals').map((a) => a.getAttribute('href'))).toEqual(['/he/english-games/animals/', '/he/english-games/']);
  });
});

describe('pause', () => {
  it.each(gameIds)('%s: a pause button during play only; it holds the clock and the sound, Continue goes on', async (id) => {
    vi.stubGlobal('fetch', () => new Promise(() => {}));
    const g = openGame(id), root = document.documentElement;
    expect(root.classList.contains('cde-play')).toBe(false);
    window.CDE_WAY.pause(); expect(window.CDE_WAY.paused).toBe(false);                // nothing to pause on the start screen
    g.start(); await tick(700);
    expect(root.classList.contains('cde-play')).toBe(true);
    const now = window.CDE_NOW(), said = g.said.length;
    document.getElementById('cdePause').click();
    const page = () => [...document.querySelectorAll('#app, #topbar, #dock, #play')].map((e) => e.innerHTML).join('');
    const held = page(), pos = id === 'word-zapper' ? window.WZ.dbg.spriteY() : id === 'category-conveyor' ? window.CC.dbg.state.items.map((i) => i.x).join() : '';
    expect(document.getElementById('cdeCard')).toBeTruthy();
    await tick(60000);
    expect(g.said.length, 'a sound started during the pause').toBe(said);
    expect(page()).toBe(held);
    if (id === 'word-zapper') { expect(window.WZ.dbg.spriteY()).toBe(pos); expect(window.WZ.dbg.shields).toBe(3); }
    if (id === 'category-conveyor') expect(window.CC.dbg.state.items.map((i) => i.x).join()).toBe(pos);
    expect(window.CDE_NOW() - now).toBeLessThan(5);
    document.querySelector('#cdeCard .cde-on').click();
    expect(document.getElementById('cdeCard')).toBeNull();
    expect(document.querySelectorAll('[inert]')).toHaveLength(0);
    await tick(4000);
    expect(window.CDE_NOW() - now).toBeGreaterThan(3900);
    if (id === 'word-zapper') expect(window.WZ.dbg.spriteY()).toBeGreaterThan(pos);
  });

  it('a word that is being said stops, and is finished after Continue; Escape works both ways', async () => {
    const g = openGame('opposites'); g.start(); await tick(100);
    const clips = []; const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { clips.push(this); return play.call(this); };
    window.cdeSay('cat'); const c = clips[0];
    expect(c.paused).toBe(false);
    let done = 0; window.cdeSayDone(1800, () => { done++; });   // the round waits for the word to end
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(window.CDE_WAY.paused).toBe(true); expect(c.paused).toBe(true);
    await tick(30000); expect(done).toBe(0);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(c.paused).toBe(false);
    await tick(300); expect(done).toBe(0);
    await tick(700); expect(done).toBe(1);
  });

  it('shows continue first, another game, game of the day and all games', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, json: () => Promise.resolve({ id: 'sound-pairs' }) }));
    const g = openGame('word-memory', '?topic=animals'); g.start(); await tick(100);
    window.CDE_WAY.pause(); await tick(10);
    const card = document.getElementById('cdeCard');
    expect(card.querySelector('button,a').textContent).toBe('Continue');
    expect(card.querySelector('.cde-nx a').getAttribute('href')).toContain('topic=animals');
    expect(card.textContent).toContain('Game of the day: Sound Pairs');
    expect(card.querySelector('a[href="/games/"]')).toBeTruthy();
    expect([...document.body.children].filter((c) => c !== card && c.tagName !== 'SCRIPT').every((c) => c.hasAttribute('inert'))).toBe(true);
  });
});

describe('the quiet offer', () => {
  it('level cards: nothing after one level, one line under the buttons after two; it does not take a tap that was on its way', async () => {
    openGame('opposites');
    const box = document.createElement('div'); box.innerHTML = '<button>Next level</button>'; document.body.appendChild(box);
    window.CDE_LEVEL({ game: 'opposites', level: 0, stars: 3, at: box }); expect(box.querySelector('.cde-offer')).toBeNull();
    window.CDE_LEVEL({ game: 'opposites', level: 1, stars: 3, at: box });
    const a = box.querySelector('.cde-offer a');
    expect(box.lastElementChild.className).toBe('cde-offer');
    expect(a.style.pointerEvents).toBe('none'); await tick(800); expect(a.style.pointerEvents).toBe('');
  });
  it('stuck twice on the same level: an easier game; once, or on two different levels: nothing', () => {
    openGame('spelling-forge');
    const at = document.createElement('div');
    window.CDE_LEVEL({ game: 'missing-letter', level: 1, stars: 1, at }); expect(at.children).toHaveLength(0);
    window.CDE_LEVEL({ game: 'missing-letter', level: 1, stars: 1, at });
    expect(at.textContent).toContain('an easier game');
  });
  it('games that never stop: a small button in the top band after two levels, which opens the pause card', async () => {
    const g = openGame('word-zapper'); g.start(); await tick(300);
    while (window.WZ.dbg.tier < 2) { window.WZ.dbg.solveForTest(); await tick(300); }
    expect(document.getElementById('cdeChip')).toBeNull();
    while (window.WZ.dbg.tier < 3) { window.WZ.dbg.solveForTest(); await tick(300); }
    const chip = document.getElementById('cdeChip');
    expect(chip.parentNode.id).toBe('cdeBand');
    chip.click(); expect(window.CDE_WAY.paused).toBe(true); expect(document.getElementById('cdeChip')).toBeNull();
  });
  it('is not counted twice: game-clicks.js skips everything marked data-cde-quiet', async () => {
    const g = openGame('word-zapper'); g.start(); await tick(100); window.CDE_WAY.pause();
    for (const n of document.querySelectorAll('#cdeBand button, #cdeCard button, #cdeCard a')) expect(n.hasAttribute('data-cde-quiet')).toBe(true);
    expect(read('game-clicks.js').match(/\[data-cde-quiet\]'/g)).toHaveLength(2);
  });
});

describe('played again without leaving the page', () => {
  it.each(['word-zapper', 'spelling-forge', 'category-conveyor'])('%s: the end screen keeps one next game and one play-again button', (id) => {
    openGame(id);
    const again = document.getElementById('againBtn');
    for (const good of [true, false, true]) {
      window.CDE_END({ game: id, again, good });
      expect(document.querySelectorAll('.cde-end')).toHaveLength(1); expect(document.querySelectorAll('.cde-nx')).toHaveLength(1);
      expect(document.querySelectorAll('.cde-end #againBtn')).toHaveLength(1);
    }
  });
});

describe('counts: daily totals from a closed list', () => {
  let sent;
  const has = Object.getOwnPropertyDescriptor(navigator, 'sendBeacon');
  beforeEach(() => { sent = []; Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: (u, b) => { const j = JSON.parse(b); if (u === '/api/land' && j.batch?.[0].e === 'ge') { expect(Object.keys(j).sort()).toEqual(['batch', 'l']); expect(j.batch).toHaveLength(1); expect(Object.keys(j.batch[0]).sort()).toEqual(['e', 'i']); sent.push(j.batch[0].i); } return true; } }); });
  afterEach(() => { if (has) Object.defineProperty(navigator, 'sendBeacon', has); else delete navigator.sendBeacon; });
  const tap = (n) => { n.addEventListener('click', (e) => e.preventDefault(), { once: true }); n.click(); };
  const take = () => sent.splice(0);

  it('the server knows every game and every item the pages send', () => {
    openGame('opposites');
    expect([...GE_GAMES].sort()).toEqual(Object.keys(window.CDE_WAY.GAMES).sort());
    const src = read('next-game.js') + read('end-card.js');
    for (const it of GE_ITEMS) expect(src, it).toContain(`'${it}'`);
  });
  it('pause: opened, continue, another game, the game of the day', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ id: 'three-blue-cats' }) }));
    const g = openGame('opposites'); g.start(); await tick(100); take();
    document.getElementById('cdePause').click(); await tick(0); expect(take()).toEqual(['opposites_pause']);
    tap(document.querySelector('#cdeCard .cde-nx a')); expect(take()).toEqual(['opposites_pause-other']);
    tap(document.querySelector('#cdeCard a[href="/games/three-blue-cats/"]')); expect(take()).toEqual(['opposites_pause-day']);
    document.querySelector('#cdeCard .cde-on').click(); expect(take()).toEqual(['opposites_pause-on']);
  });
  it('the quiet offer and the easier game: shown and taken', () => {
    openGame('missing-letter'); const at = document.body.appendChild(document.createElement('div')); take();
    const level = (stars) => window.CDE_LEVEL({ game: 'missing-letter', level: 1, stars, at });
    level(3); expect(take()).toEqual([]);
    level(3); expect(take()).toEqual(['missing-letter_offer-view']);
    tap(at.querySelector('a')); expect(take()).toEqual(['missing-letter_offer-tap']);
    at.textContent = ''; level(1); take(); at.textContent = ''; level(1); expect(take()).toEqual(['missing-letter_easier-view']);
    tap(at.querySelector('a')); expect(take()).toEqual(['missing-letter_easier-tap']);
  });
  it('the small button in the top band: its game counts as the offer taken, not as a game from the pause', async () => {
    const g = openGame('word-zapper'); g.start(); await tick(100); take();
    for (let i = 0; i < 2; i++) window.CDE_LEVEL({ game: 'word-zapper', level: i });
    expect(take()).toEqual(['word-zapper_offer-view']);
    document.getElementById('cdeChip').click(); expect(take()).toEqual(['word-zapper_pause']);
    tap(document.querySelector('#cdeCard .cde-nx a')); expect(take()).toEqual(['word-zapper_offer-tap']);
  });
  it('the end card: seen, next, again, keep playing once each, and an easier game after two poor runs', () => {
    openGame('word-memory'); take();
    const box = document.body.appendChild(document.createElement('div')), again = box.appendChild(document.createElement('button')), more = document.createElement('button');
    const end = (good) => window.CDE_END({ game: 'word-memory', again, more, good });
    end(true); end(true); expect(take()).toEqual(['word-memory_view-good', 'word-memory_view-good']);
    more.click(); again.click(); tap(box.querySelector('.cde-nx a'));
    expect(take()).toEqual(['word-memory_more', 'word-memory_again', 'word-memory_next']);
    end(false); end(false); expect(take()).toEqual(['word-memory_view-low', 'word-memory_view-low', 'word-memory_easier-view']);
    tap(box.querySelector('.cde-nx a')); expect(take()).toEqual(['word-memory_next', 'word-memory_easier-tap']);
  });
  it('nothing is sent from our own browsers', async () => {
    localStorage.setItem('cde_internal', '1');
    const g = openGame('opposites'); g.start(); await tick(100); window.CDE_WAY.pause(); window.CDE_WAY.resume();
    expect(sent).toEqual([]);
  });
});

describe('share to Google Classroom', () => {
  const pointer = (kind) => { window.matchMedia = (q) => ({ matches: q.includes(kind), addEventListener() {}, removeEventListener() {} }); };
  const real = window.matchMedia; afterEach(() => { window.matchMedia = real; });
  const link = async (search, id = 'word-memory') => { const g = openGame(id, search); g.start(); await tick(100); window.CDE_WAY.pause(); return document.querySelector('#cdeCard a[href^="https://classroom.google.com/"]'); };
  it('on a computer: one plain link with the game, its topic and language; no Google script', async () => {
    pointer('fine');
    const a = await link('?lang=he&topic=food'), u = new URL(a.href);
    expect(u.origin + u.pathname).toBe('https://classroom.google.com/share');
    expect(u.searchParams.get('url')).toBe('https://childrendoenglish.com/games/word-memory/?topic=food&lang=he&via=cls');
    expect(u.searchParams.get('title')).toBe('Word Memory: food, free English game, no sign-up');
    expect(a.rel).toBe('noopener noreferrer'); expect(a.hasAttribute('data-cde-quiet')).toBe(true);
    const sent = []; Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: (u, b) => sent.push(b) });
    a.addEventListener('click', (e) => e.preventDefault()); a.click(); delete navigator.sendBeacon;
    expect(sent).toEqual(['{"batch":[{"e":"ge","i":"word-memory_classroom"}],"l":"he"}']);
    window.CDE_WAY.resume();
    window.CDE_END({ game: 'word-memory', again: document.body.appendChild(document.createElement('div')).appendChild(document.createElement('button')), good: true });
    expect(document.querySelectorAll('.cde-end a[href^="https://classroom.google.com/"]')).toHaveLength(1);
    expect(read('next-game.js')).not.toMatch(/apis\.google|platform\.js/);
  });
  it('not on a phone, and not for a pupil who came from a class link', async () => {
    pointer('coarse'); expect(await link('')).toBeNull();
    pointer('fine'); expect(await link('?via=cls')).toBeNull();
    expect(await link('', 'opposites')).toBeNull();   // the same tab goes on to the next game
  });
});
