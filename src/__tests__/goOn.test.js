// A returning child goes on where the game was left (public/games/go-on.js): the rule, the note cde_go in this browser, and every game
// with a start screen on its own page. The hub's "Continue" card and "Not you? Start fresh" are in hubScripts.test.js.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openGame, closeGame, tick, gameIds, read } from './helpers/gamePage.js';
import { gameOnTopic, topicsOfGame } from '../data/topicPages.js';
import { deletedByDeleteAll, removePlayer, resetPlayerProgress } from '../utils/storage';
import en from '../utils/i18n.js?raw';
import he from '../utils/i18n-he.js?raw';
import es from '../utils/i18n-es.js?raw';

vi.setConfig({ testTimeout: 60000 });   // whole levels on a fake clock: slow on a busy machine
const DAY = 864e5, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const GO = () => window.CDE_GO, note = () => JSON.parse(localStorage.getItem('cde_go') || 'null');
const label = () => $('#startBtn').textContent.trim(), row = () => $$('.cde-levels button').map((b) => b.textContent);
// where Start starts, told as a child sees it: the button of a game page that has just been opened
const back = (id = 'opposites', q = '') => { openGame(id, q); return label(); };
const keep = (o, game = 'opposites', topic = '', who = '') => localStorage.setItem('cde_go', JSON.stringify({ [who]: { [game]: { [topic]: { d: [], t: Date.now(), ...o } } } }));
const family = (active, ...ids) => localStorage.setItem('childrendoenglish-players', JSON.stringify({ schemaVersion: 2, activePlayerId: active, players: ids.map((id) => ({ id, name: id })) }));

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] }); vi.setSystemTime(new Date('2027-01-10T10:00:00Z')); localStorage.clear(); sessionStorage.clear(); });
afterEach(() => { closeGame(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe('where a game opens', () => {
  const after = (...levels) => { localStorage.clear(); openGame('opposites'); for (const [l, s] of levels) GO().done(l, s); return back(); };
  it('a first visit looks as before: Start, and no row of levels', () => { expect(back()).toBe('Start'); expect(row()).toEqual([]); expect(note()).toBeNull(); });
  it('the first level not done well yet', () => {
    expect(after([0, 3])).toBe('Level 2'); expect(after([0, 2], [1, 3])).toBe('Level 3');
    expect(row()).toEqual(['1', '2', '3']);
    expect(after([1, 3])).toBe('Level 3');             // chosen from the row: on from there
    expect(after([1, 3], [2, 3])).toBe('Start');       // the last one done, level 1 never
    expect(after([0, 3], [1, 3], [0, 3])).toBe('Level 3');   // an old level played again takes nothing away
  });
  it('a poor last try: the same level again', () => {
    expect(after([0, 3], [1, 1])).toBe('Level 2'); expect(after([0, 3], [1, 3], [2, 0])).toBe('Level 3'); expect(after([0, 1])).toBe('Start'); expect(row()).toEqual([]);
    expect(after([0, 3], [1, 1], [2, 3])).toBe('Level 2');   // a poor level that was walked past waits for the child
  });
  it('every level done: the hardest one, or free play where the game has it, never level 1', () => {
    expect(after([0, 3], [1, 2], [2, 3])).toBe('Level 3');
    openGame('word-memory'); for (const l of [0, 1, 2]) GO().done(l, 3);
    expect(back('word-memory')).toBe('Keep playing'); expect(GO().place('word-memory')).toEqual({ c: 'animals', l: 0 }); $('#startBtn').click(); expect(window.WM.S.lvl).toBe(3);
    GO().done(3, 1); expect(back('word-memory')).toBe('Keep playing');   // a hard board in free play is no way back to the levels
    openGame('yesterday-i'); for (const l of [0, 1, 2]) GO().done(l, 3);
    openGame('yesterday-i').start(); expect(window.GR.S.free).toBe(true);
  });
  it('after 30 days one level lower', () => {
    openGame('opposites'); GO().done(0, 3); GO().done(1, 3);
    vi.advanceTimersByTime(29 * DAY); expect(back()).toBe('Level 3');
    vi.advanceTimersByTime(2 * DAY); expect(back()).toBe('Level 2');
    keep({ l: 3, f: 1, d: [0, 1, 2], t: Date.now() - 40 * DAY }, 'word-memory', 'animals'); expect(back('word-memory')).toBe('Level 3');
    keep({ l: 0, t: Date.now() - 40 * DAY }); expect(back()).toBe('Start');
  });
  it('one place for every topic; the topic buttons stay where they are when another topic is tapped', () => {
    openGame('word-memory', '?topic=food'); GO().done(0, 3); GO().done(1, 3);
    openGame('word-memory', '?topic=mixed'); GO().done(0, 3);
    expect(back('word-memory', '?topic=food')).toBe('Level 3'); expect(back('word-memory', '?topic=mixed')).toBe('Level 2');
    expect(back('word-memory')).toBe('Start'); expect(row()).toHaveLength(3);   // animals: nothing yet, but the row is there from the start
    $('[data-topic="food"]').click(); expect(label()).toBe('Level 3'); expect(row()).toHaveLength(3);
    $('#startBtn').click(); expect([window.WM.S.topic, window.WM.S.lvl]).toEqual(['food', 2]);
    openGame('word-memory', '?topic=food'); $('[data-topic="home"]').click(); expect(label()).toBe('Start'); $('#startBtn').click(); expect(window.WM.S.lvl).toBe(0);
    openGame('letter-twins', '?track=sounds'); GO().done(0, 3);
    expect(back('letter-twins')).toBe('Start'); $('[data-track="sounds"]').click(); expect(label()).toBe('Level 2');
  });
  it('a game without topics has one place, whatever topic a link names', () => { openGame('opposites', '?topic=animals'); GO().done(0, 3); expect(Object.keys(note()[''].opposites)).toEqual(['']); expect(back()).toBe('Level 2'); });
  it('a link that asks for a level, for words or for the class wins, and a word link leaves nothing behind', () => {
    keep({ l: 2, d: [0, 1] });
    expect(back('opposites', '?level=2')).toBe('Level 2'); expect(back('opposites', '?level=1')).toBe('Start'); for (const bad of ['0', '9', 'x', '1.5']) expect(back('opposites', `?level=${bad}`), bad).toBe('Level 3');
    keep({ l: 4, d: [0, 1, 2, 3] }, 'category-conveyor');
    for (const q of ['?words=cat,dog', '?words=cat,dog&from=ladder', '?class=1']) { expect(back('category-conveyor', q), q).toBe('START SORTING'); expect(row()).toEqual([]); GO().done(0, 3); }
    expect(note()['']['category-conveyor'][''].l).toBe(4); expect(back('category-conveyor')).toBe('Level 5');
  });
  it('level 1 and every other level are one tap away; "play again" starts where this run began', async () => {
    keep({ l: 2, d: [0, 1] }); openGame('opposites');
    $$('.cde-levels button')[0].click(); expect(window.OPP.S.lvl).toBe(0); expect(GO().from()).toBe(0);
    openGame('opposites').start(); expect(window.OPP.S.lvl).toBe(2);
    for (let k = 0; k < 400 && !$('#againBtn'); k++) { window.OPP.dbg.solveForTest(); await tick(300); }
    $('#againBtn').click(); expect(window.OPP.S.lvl).toBe(2);
  });
  it('a good run is judged by the levels played, not by three', () => {
    openGame('opposites'); GO().at(); GO().done(2, 1); expect([GO().fair(2, 6), GO().fair(3, 6)]).toEqual([true, false]);
    GO().at(); for (const l of [0, 0, 1, 2]) GO().done(l, 3); expect([GO().fair(6, 6), GO().fair(7, 6)]).toEqual([true, false]);
  });
  it('Hebrew: the same words the games use', () => { keep({ l: 1, d: [0] }); expect(back('opposites', '?lang=he')).toBe('שלב 2'); expect($('.cde-levels').getAttribute('dir')).toBe('rtl'); expect($('.cde-levels').textContent).toBe('שלב123'); });
});

describe('the note in this browser (cde_go)', () => {
  it('several players: each has a place of their own; one player also gets what was played before', () => {
    openGame('opposites'); GO().done(0, 3);
    family('a', 'a'); expect(back()).toBe('Level 2'); GO().done(1, 3); expect(note().a.opposites[''].l).toBe(2);
    family('b', 'a', 'b'); expect(back()).toBe('Start'); expect(row()).toEqual([]); GO().done(0, 3); expect(back()).toBe('Level 2');
    family('a', 'a', 'b'); expect(back()).toBe('Level 3');
    family('gone', 'a', 'b'); expect(back()).toBe('Level 2');      // nobody chosen: the place of the device
    localStorage.setItem('childrendoenglish-players', '{no'); expect(back()).toBe('Level 2');
  });
  it('a deleted or reset player leaves no place behind', () => {
    family('a', 'a', 'b'); openGame('opposites'); GO().done(0, 3); family('b', 'a', 'b'); GO().done(0, 3);
    removePlayer('b'); expect(Object.keys(note())).toEqual(['a']);
    localStorage.setItem('cde_go', JSON.stringify({ ...note(), '': { opposites: { '': { l: 2, d: [], t: Date.now() } } } }));
    resetPlayerProgress('a'); expect(note()).toEqual({}); expect(back()).toBe('Start');
    expect(deletedByDeleteAll('cde_go')).toBe(true);
  });
  it('broken notes and blocked storage: level 1, no error, and the game plays', () => {
    for (const v of ['{no', 'null', '[]', '7', '"x"', '{"":7}', '{"":{"opposites":[1]}}', '{"":{"opposites":{"":{"l":"2","t":1}}}}', '{"":{"opposites":{"":{"l":-1,"t":1}}}}', '{"":{"opposites":{"":{"l":2}}}}']) {
      localStorage.setItem('cde_go', v); expect(back(), v).toBe('Start'); GO().done(0, 3); expect(back(), v).toBe('Level 2');
    }
    keep({ l: 50 }); expect(back()).toBe('Level 3');
    keep({ l: 1, d: 'x' }); openGame('opposites'); GO().done(1, 3); expect(back()).toBe('Level 3');
    for (const k of ['getItem', 'setItem', 'removeItem']) vi.spyOn(localStorage, k).mockImplementation(() => { throw new Error('blocked'); });
    openGame('opposites').start(); expect(window.OPP.S.lvl).toBe(0); GO().done(0, 3); GO().forget(); expect(GO().place('opposites')).toBeNull();
  });
  it('nothing in Arabic: its privacy page does not name it', () => {
    keep({ l: 2, d: [0, 1] }); const was = localStorage.getItem('cde_go');
    for (const [q, saved] of [['', 'ar'], ['?lang=xx', 'ar']]) {
      localStorage.setItem('cde_lang', saved); openGame('opposites', q); GO().done(0, 3);
      expect(localStorage.getItem('cde_go'), q + saved).toBe(was); expect(row()).toEqual([]); $('#startBtn').click(); expect(window.OPP.S.lvl).toBe(0); expect(GO().place('opposites')).toBeNull();
    }
    localStorage.setItem('cde_lang', 'ar'); expect(back('opposites', '?lang=en')).toBe('Level 3');
    localStorage.clear(); localStorage.setItem('cde_lang', 'ar'); localStorage.setItem('cde_yi_best', '{"ed":2}'); openGame('yesterday-i').start(); expect(window.GR.S.lvl).toBe(1);   // its stars are named there
    expect(en).toMatch(/level reached in each game \(by topic, and by player[^"]*this browser only[^"]*that button clears it too/); expect(he).toMatch(/השלב שאליו הגיעו בכל משחק[^"]*רק בדפדפן הזה[^"]*אותו כפתור מוחק גם אותו/);
  });
  it('kept in Spanish, in Spanish words: the Spanish privacy page names it (since January 2027)', () => {
    for (const [q, saved] of [['?lang=es', ''], ['', 'es']]) {
      localStorage.clear(); localStorage.setItem('cde_lang', saved); openGame('opposites', q); GO().done(0, 3);
      expect(note(), q + saved).not.toBeNull(); expect(back('opposites', q)).toBe('Nivel 2'); expect(row()).toEqual(['1', '2', '3']);
    }
    expect(es).toMatch(/nivel alcanzado en cada juego \(por tema, y por jugador[^\n]*solo en este navegador[^\n]*Eliminar Todos los Datos[^\n]*borra también esta nota y ese nivel/);
  });
  it('sends nothing', () => { const s = read('go-on.js'); expect(s).not.toMatch(/sendBeacon|fetch\(|XMLHttpRequest|\/api\//); });
});

describe('while the page is read', () => {
  it('waits for the whole Start button, then the label and the row are there before the next paint', async () => {
    vi.useRealTimers(); keep({ l: 1, d: [0] }); window.history.replaceState(null, '', '/games/opposites/'); document.body.innerHTML = '';
    const loading = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    new Function(read('go-on.js'))();
    const b = document.createElement('button'); b.id = 'startBtn'; b.dataset.levels = '3'; b.setAttribute('data-l10n', 'start'); document.body.append(b); await Promise.resolve();
    b.append('Start'); expect(b.textContent).toBe('Start');
    document.body.append(' '); await Promise.resolve();   // one microtask: an observer's turn, before anything is painted
    expect(label()).toBe('Level 2'); expect(row()).toEqual(['1', '2', '3']); loading.mockRestore();
  });
});

describe('every game with a start screen', () => {
  const level = () => window.WZ ? window.WZ.dbg.tier : window.CC ? window.CC.dbg.level : window.SF ? window.SF.state.level : window.GR ? window.GR.S.lvl + 1 : +$('.hud, #wmHud, .hud-level').textContent.match(/\d+/)[0];
  const hub = [...gameIds];
  it('is on this list by itself', () => { expect(hub.length).toBeGreaterThanOrEqual(22); for (const id of hub) { const h = read(`${id}/index.html`); expect(h, id).toMatch(/id="startBtn" data-levels="\d+"/); expect(h.slice(0, h.indexOf('</head>')), `${id}: in the head, not deferred`).toContain('<script src="../go-on.js"></script>'); } });
  it.each(hub)('%s: opens at the saved level, and says so', async (id) => {
    openGame(id); const n = +$('#startBtn').dataset.levels, topic = $('#startBtn').dataset.topics || '';
    $('#startBtn').click(); await tick(50); const all = $('#app .hud-level, #wmHud'), of = all && all.textContent.match(/\d+ of (\d+)/); if (of) expect(+of[1], 'data-levels').toBe(n); expect(level()).toBe(1);
    for (const l of [2, n]) {
      keep({ l: l - 1, d: [0] }, id, topic); const g = openGame(id); expect(label()).toBe(`Level ${l}`);
      if (id === 'where-is-it' || id === 'pronoun-swap' || id === 'yesterday-i') { expect(row()).toEqual([]); expect($$('#levels .lv')).toHaveLength(n); } else expect(row()).toHaveLength(n);
      g.start(); await tick(50); expect(level()).toBe(l);
    }
  });
  // one real level from the first round to the last: the game itself says how it went
  const hook = { opposites: 'OPP', 'odd-one-out': 'OO', 'true-or-false': 'TF', feelings: 'FE', 'sentence-builder': 'SB', 'beginning-sounds': 'BS', 'simon-says': 'SS', 'rhyme-time': 'RT', 'missing-letter': 'ML', 'shopping-list': 'SL', 'picture-bingo': 'PB', 'word-memory': 'WM', 'word-zapper': 'WZ', 'spelling-forge': 'SF', 'where-is-it': 'GR' };
  it.each(Object.keys(hook))('%s: level 1 played well, and the next visit starts at level 2', async (id) => {
    openGame(id).start(); await tick(700);
    for (let k = 0; k < 900 && !note(); k++) { const g = window[hook[id]]; g.dbg.solveForTest(); if (id === 'spelling-forge') g.forge(); await tick(250); }
    openGame(id); expect(label()).toBe('Level 2');
  });
  it('Word Memory after one hard level: the stars of that level, not a third of them', async () => {
    keep({ l: 2, d: [0, 1] }, 'word-memory', 'animals'); openGame('word-memory').start();
    for (let k = 0; k < 400 && window.WM.S.phase === 'play'; k++) { window.WM.dbg.solveForTest(); await tick(400); } await tick(4000);
    expect($$('#app .card .stars .on')).toHaveLength(3); expect(label()).toBe('Keep playing');
  });
  it('Missing Letter after one hard level: "of 8", not "of 24"', async () => {
    keep({ l: 2, d: [0, 1] }, 'missing-letter'); openGame('missing-letter').start();
    for (let k = 0; k < 400 && !$('#app .card'); k++) { window.ML.dbg.solveForTest(); await tick(300); }
    expect($('#app .score').textContent).toMatch(/^(\d+) \/ \1$/);
  });
  it('the hub opens the same topic: every topic of a game that keeps places by topic has a link', () => {
    for (const id of hub) if (read(`${id}/index.html`).includes('class="cde-topics"')) for (const t of topicsOfGame(id)) expect(gameOnTopic(id, t, { lang: 'en' }), `${id} ${t}`).toBeTruthy();
  });
});
