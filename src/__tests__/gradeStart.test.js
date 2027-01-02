// A child who chose an older grade on the home page starts each game at a level that fits, and the grades a game is shown
// under are true. The table is in src/data/gameHub.js (grades, levels, from, hard); scripts/gen-grade-start.mjs copies it, with
// the one rule that reads it, to public/games/grade-start.js; go-on.js and the games with a place of their own ask that file.
// THE STOP RULE of this change: a child without a grade, or of grades 1-2, opens every game at level 1. The walk at the end
// opens all the games that way.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import process from 'node:process';
import { openGame, closeGame, gameIds, read } from './helpers/gamePage.js';
import { SPOTLIGHT_GAMES, HUB_ONLY_GAMES } from '../data/arcadeGames.js';
import { GAME_HUB, GRADE_GROUPS, START_KEYS, firstLevel, hardRange } from '../data/gameHub.js';
import { render, table, page } from '../../scripts/gen-grade-start.mjs';
import { groupsOf, say } from '../../scripts/hub/shell.mjs';
import { homeBody } from '../../scripts/hub/home.mjs';
import { byPlays, firstGame, startHere, dayTurns } from '../../scripts/hub/rank.mjs';
import { hubContext } from '../../scripts/hub/context.mjs';
import en from '../utils/i18n.js?raw';
import he from '../utils/i18n-he.js?raw';
import es from '../utils/i18n-es.js?raw';
import ar from '../utils/i18n-ar.js?raw';

vi.setConfig({ testTimeout: 60000 });
const ROOT = process.cwd();
const ALL = [...SPOTLIGHT_GAMES, ...HUB_ONLY_GAMES].map((g) => g.id);
const OWN = ['three-blue-cats', 'robot-chef', 'treasure-map', 'who-is-it', 'word-in-the-wall', 'letter-trail'];   // their own note, no start screen
const GRADES = ['', 'g12', 'g3', 'g4', 'g56'];
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const GO = () => window.CDE_GO, GS = () => window.CDE_GRADE_START;
const label = () => $('#startBtn').textContent.trim(), row = () => $$('.cde-levels button').map((b) => b.textContent);
const grade = (g) => (g ? localStorage.setItem('cde_grade', g) : localStorage.removeItem('cde_grade'));
const keep = (o, game, topic = '') => localStorage.setItem('cde_go', JSON.stringify({ '': { [game]: { [topic]: { d: [], t: Date.now(), ...o } } } }));

// a game without a start screen, run from its own page: its scripts in the order of the page
function openOwn(id, search = '') {
  closeGame();
  // these games draw on every frame: only the clock they wait on is faked, as in their own play tests
  vi.useRealTimers(); vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] }); vi.setSystemTime(new Date('2027-01-10T10:00:00Z'));
  const html = read(`${id}/index.html`);
  document.body.innerHTML = html.slice(html.indexOf('<body'), html.indexOf('</body>')).replace(/<body[^>]*>/, '').replace(/<script[\s\S]*?<\/script>/g, '');
  window.history.replaceState(null, '', `/games/${id}/${search}`);
  delete window.CDE_WAY; delete window.CDE_PLAYING;
  const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
  for (const m of html.matchAll(/<script src="(\.[^"]+)"[^>]*><\/script>/g)) (0, eval)(read(`${id}/${m[1]}`));
  state.mockRestore();
}
const OWN_S = { 'three-blue-cats': () => window.TBC.S, 'robot-chef': () => window.RC.S, 'treasure-map': () => window.TM.S, 'who-is-it': () => window.WI.S, 'word-in-the-wall': () => window.WITW.S };
const OWN_KEY = { 'three-blue-cats': 'cde_tbc', 'robot-chef': 'cde_rc', 'treasure-map': 'cde_tm', 'who-is-it': 'cde_wi' };
// how many levels a game really has: the Start button of its page, or its own data
function realLevels(id) {
  if (!OWN.includes(id)) return +read(`${id}/index.html`).match(/id="startBtn" data-levels="(\d+)"/)[1];
  const w = {}; const run = (f) => new Function('window', read(`${id}/${f}`))(w);
  if (id === 'who-is-it') { run('core.js'); return w.WI_CORE.LEVELS.length; }
  run('data.js'); return (w.RC_DATA || w.TBC_DATA || w.TM_DATA || w.WITW_DATA || w.CDE_DATA).LEVELS.length;
}

beforeEach(() => {
  vi.stubGlobal('Audio', class { play() { return Promise.resolve(); } pause() {} load() {} addEventListener() {} removeEventListener() {} });
  vi.stubGlobal('fetch', () => Promise.resolve({ blob: () => null }));
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] });
  vi.setSystemTime(new Date('2027-01-10T10:00:00Z')); localStorage.clear(); sessionStorage.clear();
});
afterEach(() => { closeGame(); for (const k of ['CDE_GRADE_START', 'RC', 'TBC', 'TM', 'WI', 'WITW', 'LT']) delete window[k]; vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('the table (src/data/gameHub.js)', () => {
  it('every game has its span, its number of levels and its first levels; the levels exist', () => {
    expect(Object.keys(GAME_HUB).sort()).toEqual([...ALL].sort());
    for (const id of ALL) {
      const h = GAME_HUB[id];
      expect(h.levels, `${id}: levels as the game has them`).toBe(realLevels(id));
      expect(Object.keys(h.from).every((k) => START_KEYS.includes(k)), `${id}: only grade 3 and up can start higher`).toBe(true);
      for (const k of Object.keys(h.from)) { expect(Number.isInteger(h.from[k]) && h.from[k] >= 1 && h.from[k] <= h.levels, `${id} ${k}: level ${h.from[k]} of ${h.levels}`).toBe(true); }
    }
  });
  // THE RULE: a grade button has a first level exactly when its grades meet the game's span. So no game is offered to a grade above
  // its content, and a game that reaches a grade always says where that grade starts. An older grade never starts lower.
  it('a grade has a first level exactly when it meets the span; nothing above the content; an older grade never starts lower', () => {
    for (const id of ALL) {
      const { grades: [lo, hi], from } = GAME_HUB[id];
      expect(lo >= 1 && hi <= 6 && lo <= hi, id).toBe(true);
      for (const { key, grades } of GRADE_GROUPS.filter((g) => START_KEYS.includes(g.key))) {
        const meets = grades.some((g) => g >= lo && g <= hi);
        expect(firstLevel(id, key) > 0, `${id} ${key}: span ${lo}-${hi}`).toBe(meets);
        expect(groupsOf(id).includes(key), `${id} ${key}: on the home page`).toBe(meets);
        if (Math.min(...grades) > hi) expect(key in from, `${id}: nothing for ${key}, above its content`).toBe(false);
      }
      expect('g12' in from, id).toBe(false);
      const l = START_KEYS.map((k) => from[k]).filter(Boolean);
      expect([...l].sort((a, b) => a - b), `${id}: ${l}`).toEqual(l);
    }
  });
  it('hard lies inside the span: a game for grades 2-3 is never "5"', () => {
    for (const id of ALL) { const [a, b] = hardRange(GAME_HUB[id].grades); expect(GAME_HUB[id].hard >= a && GAME_HUB[id].hard <= b, `${id}: hard ${GAME_HUB[id].hard}, span ${GAME_HUB[id].grades}`).toBe(true); }
    expect(GAME_HUB['sentence-builder']).toMatchObject({ grades: [2, 3], hard: 3 });   // was "5" for "This is a cat."
  });
  it('the spans as they were judged (a change here is a change of what a grade is offered)', () => {
    const shown = (key) => ALL.filter((id) => groupsOf(id).includes(key)).length;
    expect(GRADE_GROUPS.map((g) => [g.key, shown(g.key)])).toEqual([['g12', 24], ['g3', 25], ['g4', 17], ['g56', 8]]);
    expect(ALL.filter((id) => groupsOf(id).includes('g56')).sort()).toEqual(['pronoun-swap', 'robot-chef', 'sound-pairs', 'spelling-forge', 'three-blue-cats', 'treasure-map', 'who-is-it', 'yesterday-i']);
  });
});

describe('the copy the games read (public/games/grade-start.js)', () => {
  it('is what the table says now, and every game page loads it before the script that asks it', () => {
    expect(read('grade-start.js'), 'stale: node scripts/gen-grade-start.mjs').toBe(render());
    for (const id of ALL) {
      const h = read(`${id}/index.html`);
      if (OWN.includes(id)) expect(h, id).toMatch(/src="\.\.\/grade-start\.js" defer><\/script>[\s\S]*src="\.\.\/next-game\.js" defer[\s\S]*src="\.\/game\.js" defer/);
      else expect(h.slice(0, h.indexOf('</head>')), `${id}: in the head, not deferred, before go-on.js`).toMatch(/<script src="\.\.\/grade-start\.js"><\/script>\s*<script src="\.\.\/go-on\.js"><\/script>/);
    }
    expect([...gameIds].sort()).toEqual(ALL.filter((id) => !OWN.includes(id)).sort());
  });
  it('reads the grade and the language, writes nothing and sends nothing', () => {
    const s = read('grade-start.js');
    expect(s).not.toMatch(/setItem|removeItem|sendBeacon|fetch\(|XMLHttpRequest|\/api\//);
    expect([...s.matchAll(/(?<![.\w])get\('([a-z_]+)'\)/g)].map((m) => m[1]).sort()).toEqual(['cde_grade', 'cde_lang']);
  });
});

// where Start starts, for a game with a start screen: what the button says, and the level the game then plays
const opens = (id, q) => { openGame(id, q); return GO().at(); };
describe('the start rule', () => {
  const LINKS = { none: '', level: 'level=2', words: 'words=cat,dog,sun,bus', class: 'class=1', topic: 'topic=food' };
  const SAVED = 1;   // a place at level 2
  it.each(['word-zapper', 'spelling-forge', 'word-memory', 'opposites', 'sound-pairs'])('%s: every grade, with and without a place, every kind of link, every language', (id) => {
    const n = GAME_HUB[id].levels, topic = read(`${id}/index.html`).match(/id="startBtn"[^>]*data-topics="([a-z]*)"/)?.[1] ?? null;
    let above = 0;
    for (const g of GRADES) for (const saved of [false, true]) for (const [kind, link] of Object.entries(LINKS)) for (const lang of ['en', 'he', 'es', 'ar']) {
      localStorage.clear(); grade(g);
      // the place is kept for the topic this address plays
      const t = topic === null ? '' : kind === 'topic' ? 'food' : topic;
      if (saved) keep({ l: SAVED, d: [0] }, id, t);
      const at = opens(id, `?lang=${lang}${link ? `&${link}` : ''}`), why = `${id} grade=${g || 'none'} saved=${saved} link=${kind} lang=${lang}`;
      const byGrade = START_KEYS.includes(g) ? Math.max(0, firstLevel(id, g) - 1) : 0;
      const want = kind === 'level' ? 1
        : kind === 'words' || kind === 'class' ? 0            // other words: level 1, and nothing is kept
          : lang === 'ar' ? 0                                    // nothing is kept or read there
            : saved ? SAVED                                      // a place always wins
              : kind === 'topic' ? 0                             // a link that names a topic opens as before
                : byGrade;
      expect(at, why).toBe(want);
      expect(at < n, why).toBe(true);
      if (!START_KEYS.includes(g) && !saved && kind !== 'level') expect(at, `NO GRADE ABOVE LEVEL 1: ${why}`).toBe(0);
      if (at > 0 && !saved && kind === 'none') { above++; expect(row(), `${why}: the row of levels`).toHaveLength(n); }
      if (!saved && kind === 'none' && !byGrade) expect(row(), `${why}: as before, no row`).toEqual([]);
    }
    expect(above, `${id}: some grade starts above level 1`).toBe(3 * START_KEYS.filter((k) => firstLevel(id, k) > 1).length);
  });
  it('the button says the level in words the games already use, and the game plays that level', () => {
    grade('g56'); openGame('spelling-forge'); expect(label()).toBe('Level 5'); expect(row()).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
    $('#startBtn').click(); expect(window.SF.state.level).toBe(5);
    openGame('spelling-forge', '?lang=he'); expect(label()).toBe('שלב 5'); expect($('.cde-levels').getAttribute('dir')).toBe('rtl');
    openGame('spelling-forge', '?lang=es'); expect(label()).toBe('Nivel 5');
    grade('g4'); openGame('word-zapper'); expect(label()).toBe('Level 4'); $('#startBtn').click(); expect(window.WZ.dbg.tier).toBe(4);
    grade('g4'); openGame('where-is-it'); expect(label()).toBe('Level 2'); $('#startBtn').click(); expect(window.GR.S.lvl).toBe(1);   // draws its own row of levels
  });
  it('an easier level is one tap away from the first visit', () => {
    grade('g56'); openGame('spelling-forge'); $$('.cde-levels button')[0].click(); expect(window.SF.state.level).toBe(1);
  });
  it('a junk grade, a grade nobody can choose, blocked storage: level 1', () => {
    for (const g of ['g99', 'constructor', '__proto__', 'G56', ' g56', '5']) { localStorage.setItem('cde_grade', g); expect(opens('spelling-forge', ''), g).toBe(0); expect(row()).toEqual([]); }
    grade('g56'); for (const k of ['getItem', 'setItem', 'removeItem']) vi.spyOn(localStorage, k).mockImplementation(() => { throw new Error('blocked'); });
    expect(opens('spelling-forge', '')).toBe(0);
  });
  it('a page without grade-start.js (an old copy in a cache) plays as before', () => {
    grade('g56'); openGame('spelling-forge', '', { skip: ['grade-start.js'] }); expect(GS()).toBeUndefined(); expect(GO().at()).toBe(0); expect(label()).not.toMatch(/\d/);
  });

  describe('a first try at the level the grade chose', () => {
    const first = (stars) => { localStorage.clear(); grade('g56'); openGame('spelling-forge'); const at = GO().at(); GO().done(at, stars); openGame('spelling-forge'); return label(); };
    it('went badly: one level lower next time, in the same plain words, and "play again" starts there too', () => {
      expect(first(1)).toBe('Level 4'); expect(first(0)).toBe('Level 4');
      expect(JSON.parse(localStorage.getItem('cde_go'))['']['spelling-forge'][''].l).toBe(3);
      grade('g56'); localStorage.removeItem('cde_go'); openGame('spelling-forge'); GO().done(GO().at(), 1); expect(GO().from()).toBe(3);
      // once: the level below is a place like any other, a poor try there stays there
      GO().done(3, 1); openGame('spelling-forge'); expect(label()).toBe('Level 4');
      // level 2 chosen by the grade, a poor try: level 1, and the button says Start again
      localStorage.clear(); grade('g4'); openGame('opposites'); GO().done(GO().at(), 1); openGame('opposites'); expect(GO().at()).toBe(0); expect(row()).toHaveLength(3);
    });
    it('went well: on to the next level, as for every child', () => { expect(first(3)).toBe('Level 6'); expect(first(2)).toBe('Level 6'); });
    it('a level the child chose, or a place that was kept, is never lowered', () => {
      grade('g56'); openGame('spelling-forge'); GO().done(6, 1); openGame('spelling-forge'); expect(label()).toBe('Level 7');   // chosen from the row, above the grade's
      localStorage.clear(); grade('g56'); keep({ l: 4, d: [0] }, 'spelling-forge'); openGame('spelling-forge'); GO().done(4, 1); openGame('spelling-forge'); expect(label()).toBe('Level 5');
      localStorage.clear(); openGame('spelling-forge'); GO().done(4, 1); openGame('spelling-forge'); expect(label()).toBe('Level 5');   // no grade: as before
    });
    it('keeps only what the privacy page names: the level reached in each game, in cde_go; no new key', () => {
      first(1); expect(Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).sort()).toEqual(['cde_go', 'cde_grade']);
      expect(Object.keys(JSON.parse(localStorage.getItem('cde_go'))['']['spelling-forge']['']).sort()).toEqual(['d', 'l', 't']);
    });
  });
});

describe('the games with a place of their own', () => {
  const S = (id) => OWN_S[id]().lvl;
  it.each(Object.keys(OWN_KEY))('%s: the level for the grade when nothing was played, the kept place otherwise, level 1 in Arabic', (id) => {
    for (const g of GRADES) for (const lang of ['en', 'he', 'es', 'ar']) {
      const want = START_KEYS.includes(g) && lang !== 'ar' ? Math.max(0, firstLevel(id, g) - 1) : 0, why = `${id} grade=${g || 'none'} lang=${lang}`;
      localStorage.clear(); grade(g); openOwn(id, `?lang=${lang}`); expect(S(id), why).toBe(want);
      // the level stands on the pill that opens the list of levels
      expect($('#lvl').textContent, why).toContain(String(want + 1));
      // "Not you? Start fresh" left an empty note: nothing was played, so the grade still decides
      localStorage.clear(); grade(g); localStorage.setItem(OWN_KEY[id], JSON.stringify({ lvl: 0, round: 0, wish: 0, rd: 0, done: [], free: false, world: { garden: [], home: [], sea: [] }, shelf: [], found: [] }));
      openOwn(id, `?lang=${lang}`); expect(S(id), `${why}, cleared`).toBe(want);
      // a place: a level, a round in level 1, or a finished level
      for (const kept of [{ lvl: 2 }, { lvl: 0, round: 1, wish: 1, rd: 1 }, { lvl: 0, done: [1] }]) {
        localStorage.clear(); grade(g); localStorage.setItem(OWN_KEY[id], JSON.stringify({ round: 0, wish: 0, rd: 0, done: [], world: { garden: [], home: [], sea: [] }, ...kept }));
        openOwn(id, `?lang=${lang}`); expect(S(id), `${why}, kept ${JSON.stringify(kept)}`).toBe(kept.lvl);
      }
    }
  });
  it('a link that names words, a level or a topic, and a junk grade: level 1', () => {
    for (const q of ['?level=3', '?words=cat,dog', '?class=1', '?topic=food', '?from=ladder']) { localStorage.clear(); grade('g56'); openOwn('robot-chef', q); expect(S('robot-chef'), q).toBe(0); }
    localStorage.clear(); localStorage.setItem('cde_grade', 'g99'); openOwn('robot-chef'); expect(S('robot-chef')).toBe(0);
  });
  it('three wrong tries in the first round there: the list of levels opens on the level below, once; fewer, or any later round: nothing', () => {
    const once = page(table(), START_KEYS).once;
    let e = once(6); expect(e(6, false, 3)).toBe(5); expect(e(6, false, 9)).toBe(-1);            // once
    e = once(6); expect(e(6, false, 2)).toBe(-1); expect(e(6, false, 5)).toBe(-1);                // the first round went fine: never
    e = once(6); expect(e(2, false, 5)).toBe(-1);                                                  // the child chose another level
    e = once(6); expect(e(6, true, 5)).toBe(-1);                                                   // free play
    e = once(0); expect(e(0, false, 9)).toBe(-1);                                                  // no grade: never
  });
  it('Robot Chef, grades 5-6: three orders the robot takes back, then the request done: the list of levels, on level 6, in words the game has', () => {
    grade('g56'); openOwn('robot-chef'); const RC = window.RC;
    expect(RC.S.lvl).toBe(6);
    const wrongOrder = () => { const w = RC.dbg.wantedForTest(), other = [...document.querySelectorAll('#tray .t[data-k="food"]')].find((b) => !RC.round.steps.some((s) => s.includes(b.getAttribute('data-w')))); $('#tray .t[data-k="act"][data-w="put"]').click(); other.click(); const at = $('#tray .t[data-k="at"]'); if (at) { $('#tray .t[data-k="prep"]')?.click(); at.click(); } vi.advanceTimersByTime(15000); return w; };
    let slips = 0; for (let i = 0; i < 12 && slips < 3; i++) { const left = RC.left.length; wrongOrder(); if (RC.left.length === left && $('#card').hidden) slips++; }
    expect(slips).toBe(3);
    for (let i = 0; i < 80 && $('#card').hidden && RC.roundKey === '6:0'; i++) { RC.dbg.solveForTest(); vi.advanceTimersByTime(4000); }
    vi.advanceTimersByTime(8000);
    expect($('#card').hidden).toBe(false); expect($('#cardTitle').textContent).toBe('Levels');
    expect(document.activeElement.getAttribute('data-lvl')).toBe('5');
    expect($('#card').textContent).not.toMatch(/wrong|fail|sorry|too hard/i);
    document.activeElement.click(); expect(RC.S.lvl).toBe(5); expect(RC.roundKey).toBe('5:0');
  });
  it('Word in the Wall and Letter Trail have nothing above level 1 for any grade, and do not ask', () => {
    for (const id of ['word-in-the-wall', 'letter-trail']) { expect(START_KEYS.map((k) => firstLevel(id, k)).every((l) => l <= 1), id).toBe(true); expect(read(`${id}/game.js`)).not.toContain('CDE_GRADE_START'); }
  });
});

describe('which game is offered', () => {
  const ctx = hubContext(ROOT), ranked = byPlays(ctx.games, ctx.snap);
  it('the first game and "start here" of grade 3, 4 and 5-6 have a level for that grade; no grade and grades 1-2 lead as before', () => {
    for (const lang of ['en', 'he']) {
      for (const key of START_KEYS) {
        const lead = firstGame(ranked, lang, key, ctx.snap).id, six = startHere(ranked, 6, ctx.snap, lang).filter((x) => x.groups.includes(key));
        expect(firstLevel(lead, key), `${lang} ${key}: ${lead}`).toBeGreaterThan(0);
        for (const x of six) expect(firstLevel(x.game.id, key), `${lang} ${key}: ${x.game.id}`).toBeGreaterThan(0);
        for (const id of dayTurns(ranked, ctx.snap)[key]) expect(firstLevel(id, key), `game of the day ${key}: ${id}`).toBeGreaterThan(0);
      }
    }
    expect(['all', 'g12'].map((k) => firstGame(ranked, 'en', k, ctx.snap).id)).toEqual(['odd-one-out', 'odd-one-out']);
    expect(['all', 'g12'].map((k) => firstGame(ranked, 'he', k, ctx.snap).id)).toEqual(['picture-bingo', 'picture-bingo']);
  });
  // Owner, 2 January: "good fits first, the rest below". A grade of 3 and up changes the ORDER of the home page, never which games are there.
  describe.each(['en', 'he'])('the home page, %s: good fits first, the rest below', (lang) => {
    const html = homeBody({ ...ctx, lang, h1: 'x', sharePath: '/', shareTitle: 'x', wordCount: 1, faq: [] });
    const block = (cls) => { const from = html.indexOf(`<div class="games ${cls}"`), ends = ['<h2 class="more-h"', '<p class="shr">'].map((x) => html.indexOf(x, from)).filter((i) => i > from); return from < 0 ? '' : html.slice(from, Math.min(...ends)); };
    const cards = (cls) => [...block(cls).matchAll(/<a class="g ([^"]*)"[^>]*href="\/games\/([a-z-]+)\//g)].map((m) => ({ id: m[2], cls: m[1].split(' ') }));
    // what a child of this button sees, top to bottom: Start here (its lead first), then the second list (the other fits, then the rest)
    const seen = (key) => {
      const start = cards('start').filter((c) => c.cls.includes(`s-${key}`)), more = cards('more').filter((c) => c.cls.includes(`m-${key}`));
      return [...start.filter((c) => c.cls.includes(`f-${key}`)), ...start.filter((c) => !c.cls.includes(`f-${key}`)), ...more.filter((c) => !c.cls.includes(`n-${key}`)), ...more.filter((c) => c.cls.includes(`n-${key}`))].map((c) => c.id);
    };
    it.each(START_KEYS)('%s: every one of the 28 games is there exactly once, the fitting ones before the rest, and a fitting one leads', (key) => {
      const ids = seen(key), fits = ids.map((id) => firstLevel(id, key) > 0);
      expect([...ids].sort()).toEqual([...ALL].sort());
      expect(fits.lastIndexOf(true), `${key}: ${ids}`).toBeLessThan(fits.indexOf(false));
      expect(ids[0]).toBe(firstGame(ranked, lang, key, ctx.snap).id); expect(fits[0]).toBe(true);
      expect(cards('start').filter((c) => c.cls.includes(`s-${key}`)), 'Start here stays six, all fitting').toHaveLength(6);
      for (const c of cards('start').filter((x) => x.cls.includes(`s-${key}`))) expect(firstLevel(c.id, key), c.id).toBeGreaterThan(0);
      for (const c of cards('more').filter((x) => x.cls.includes(`n-${key}`))) { expect(firstLevel(c.id, key), `${c.id} is not a fit`).toBe(0); expect(page(table(), START_KEYS).has(c.id, key), `${c.id} opens at level 1`).toBe(false); }
    });
    it('the second list has a heading in words the site already has, shows only for grade 3 and up, and hides every card that is not that grade\'s', () => {
      expect(html).toContain(`<h2 class="more-h">${say(lang, 'mixH')}</h2>`);
      const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
      expect(css).toContain('.more-h,.more .g{display:none}');
      for (const key of START_KEYS) { expect(css).toContain(`[data-grade="${key}"] .more-h{display:block}`); expect(css).toContain(`[data-grade="${key}"] .more .m-${key}{display:flex}`); expect(css).toContain(`[data-grade="${key}"] .more .n-${key}{order:1}`); }
      expect(css).not.toMatch(/data-grade="g12"\] \.more/);
      for (const c of cards('more')) expect(c.cls.filter((k) => /^[mn]-/.test(k)).every((k) => START_KEYS.includes(k.slice(2))), c.id).toBe(true);
      // no grade and grades 1-2: the page as it was, six games and the link to all of them
      for (const key of ['all', 'g12']) expect(seen(key)).toHaveLength(6);
      expect(html).toContain(say(lang, 'allGames', { n: 28 }));
    });
  });
  it('grades 5-6 in Hebrew: the first game is not a beginners\' start', () => {
    for (const lang of ['he', 'en']) {
      const lead = firstGame(ranked, lang, 'g56', ctx.snap).id;
      expect(lead).not.toBe('word-zapper');   // it opened with "cat"
      expect(firstLevel(lead, 'g56') > 1 || GAME_HUB[lead].grades[0] >= 4, `${lang}: ${lead} opens at level ${firstLevel(lead, 'g56')}`).toBe(true);
    }
  });
  it('the next game inside a game: for a grade, only games with a level for it; an easier game may be any; no grade: as before', () => {
    const next = (g, o) => { localStorage.clear(); grade(g); openGame('sound-pairs'); return window.CDE_WAY.next('sound-pairs', { visit: [], topic: '', ...o }).id; };
    const all = (g, o) => { const seen = []; localStorage.clear(); grade(g); openGame('sound-pairs'); for (let i = 0; i < 27; i++) seen.push(window.CDE_WAY.next('sound-pairs', { visit: ['sound-pairs', ...seen], topic: '', ...o }).id); return seen; };
    for (const key of START_KEYS) { const first = all(key).slice(0, ALL.filter((id) => id !== 'sound-pairs' && firstLevel(id, key)).length); for (const id of first) expect(firstLevel(id, key), `${key}: ${id}`).toBeGreaterThan(0); }
    expect(GAME_HUB[next('g56', { easier: true })].hard).toBeLessThan(GAME_HUB['sound-pairs'].hard);
    expect(new Set(all('')).size).toBe(27); expect(all('g12')).toEqual(all(''));
  });
});

describe('the privacy pages say it', () => {
  // Owner, 2 January: the page says that the grade also sets the level a game starts at. The three sentences, whole.
  it('English, Hebrew and Spanish: the grade is kept in the browser, the home page offers games by it, and games start at a level that fits it', () => {
    expect(en).toContain('So are the grade you choose on the home page and the list of games played on this device with their last time, which the home page uses to offer them again, and games start at a level that fits the grade (\\"Not you? Start fresh\\" clears both).');
    expect(he).toContain('כך גם הכיתה שבוחרים בדף הבית ורשימת המשחקים ששיחקו במכשיר הזה עם הזמן האחרון של כל משחק. דף הבית מציע לפיה את המשחקים שוב, והמשחקים מתחילים בשלב שמתאים לה. הכפתור \\"מישהו אחר? מתחילים מחדש\\" מוחק את שתיהן.');
    expect(es).toContain('Si usas el sitio en inglés o en hebreo, tampoco se nos envían el grado escolar que eliges en la página de inicio ni la lista de juegos usados en este dispositivo, con la última vez que se jugó a cada uno: se guardan en tu navegador para volver a ofrecértelos, y los juegos empiezan en un nivel adecuado para ese grado; en esa página de inicio puedes borrar las dos cosas.');
    expect(he.split('\n').find((l) => l.includes('privacyStorageDesc'))).not.toMatch(/\u05be/);   // no maqaf
  });
  it('English, Hebrew and Spanish name the grade as kept in this browser and the level reached in each game; Arabic names neither, and nothing starts higher there', () => {
    expect(en).toMatch(/saved only in your browser's local storage and are not sent to us\. So are the grade you choose on the home page/);
    expect(en).toMatch(/The level reached in each game \(by topic, and by player when there is one\) is also kept in this browser only, so that the game goes on there next time/);
    expect(he).toMatch(/נשמרים רק באחסון המקומי של הדפדפן ולא נשלחים אלינו\. כך גם הכיתה שבוחרים בדף הבית/);
    expect(he).toMatch(/גם השלב שאליו הגיעו בכל משחק \(לפי נושא, ולפי שחקן אם יש\) נשמר רק בדפדפן הזה, כדי שהמשחק ימשיך משם בפעם הבאה/);
    expect(es).toMatch(/tampoco se nos envían el grado escolar que eliges en la página de inicio[^.]*: se guardan en tu navegador/);
    expect(es).toMatch(/El nivel alcanzado en cada juego \(por tema, y por jugador si lo hay\) también se guarda solo en este navegador, para que el juego siga desde ahí la próxima vez/);
    expect(ar).not.toMatch(/cde_grade|cde_go/);
    grade('g56'); expect(opens('spelling-forge', '?lang=ar')).toBe(0); localStorage.setItem('cde_lang', 'ar'); expect(opens('spelling-forge', '')).toBe(0);
  });
});

// ---- THE STOP RULE: every game, no grade and grades 1-2, three languages: level 1 ----
describe('no grade, or grades 1-2: every game opens at level 1', () => {
  const level = () => (window.WZ ? window.WZ.dbg.tier : window.CC ? window.CC.dbg.level : window.SF ? window.SF.state.level : window.GR ? window.GR.S.lvl + 1 : +$('.hud, #wmHud, .hud-level').textContent.match(/\d+/)[0]);
  it('the walk is over all the games of the site', () => { expect(ALL).toHaveLength(28); });
  it.each(ALL)('%s', async (id) => {
    for (const g of ['', 'g12']) for (const lang of ['en', 'he', 'es']) {
      const why = `${id} grade=${g || 'none'} lang=${lang}`;
      localStorage.clear(); sessionStorage.clear(); grade(g);
      expect(page(table(), START_KEYS).grade(), why).toBe('');
      if (OWN.includes(id)) {
        openOwn(id, `?lang=${lang}`);
        expect(GS().own(id, null), why).toBe(0);
        if (OWN_S[id]) expect(OWN_S[id]().lvl, why).toBe(0);
        const pill = $('#lvl'); if (pill && /\d/.test(pill.textContent)) expect(pill.textContent.match(/\d+/)[0], why).toBe('1');
      } else {
        openGame(id, `?lang=${lang}`);
        expect(GO().at(), why).toBe(0); expect(label(), why).not.toMatch(/\d/); expect(row(), why).toEqual([]);
        $('#startBtn').click(); await vi.advanceTimersByTimeAsync(50);
        expect(level(), why).toBe(1);
      }
    }
  });
});
