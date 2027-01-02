// Treasure Map played with its real page and code (no browser): all 42 rounds by the real buttons in three languages, the
// directions spoken and not written, wrong tries, the pond, a new map after three misses, the shelf, one voice at a time.
// Sizes and looks: e2e/treasure-map.spec.js. The maps and the English: treasureMap.test.js.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

vi.setConfig({ testTimeout: 90000 });
const G = join(process.cwd(), 'public', 'games');
const read = (...p) => readFileSync(join(G, ...p), 'utf8');
let plays, playing, voices, broken;

function load(lang, keep) {
  const html = read('treasure-map', 'index.html');
  document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/<script[\s\S]*?<\/script>/g, '');
  window.history.replaceState(null, '', `/games/treasure-map/?lang=${lang}`);
  if (!keep) localStorage.clear();
  delete window.CDE_WAY; delete window.CDE_PLAYING;
  const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
  for (const f of ['../cde-l10n.js', '../next-game.js', '../end-card.js', 'l10n.js', 'data.js', 'core.js', '../three-blue-cats/art.js', 'art.js', 'game.js']) (0, eval)(read('treasure-map', f));
  state.mockRestore();
  document.dispatchEvent(new Event('DOMContentLoaded'));
}
const $ = (s) => document.querySelector(s);
const TM = () => window.TM;
const name = (src) => src.replace(/^.*\/|\.mp3$/g, '');
const node = (n) => $(`#spots [data-n="${n}"]`);
const wait = (ms = 9000) => vi.advanceTimersByTime(ms);
function to(lvl, rd, seed = 3) { TM().S.lvl = lvl; TM().S.rd = rd; TM().S.free = false; TM().S.seed = seed; TM().go(lvl); wait(); }
// what a sighted child can read: text that is on the screen
const seen = () => {
  const l = [], go = (e) => { for (const n of e.childNodes) if (n.nodeType === 3) l.push(n.nodeValue); else if (n.nodeType === 1 && !n.hidden && n.localName !== 'svg') go(n); };
  go($('#app')); return l.join(' ');
};
const NAMES = () => Object.keys(TM().D.PLACES);
const readable = () => { const t = seen(); return NAMES().filter((p) => new RegExp(`\\b${p}\\b`, 'i').test(t)); };

beforeEach(() => {
  plays = []; playing = 0; voices = 0; broken = false;
  vi.stubGlobal('Audio', class {
    constructor() { voices++; }
    play() {
      if (this.on) playing--;
      if (broken) { setTimeout(() => this.onerror?.(), 5); return Promise.resolve(); }
      this.on = true; playing++; plays.push(name(this.src)); clearTimeout(this.t); this.t = setTimeout(() => { this.on = false; playing--; this.onended?.(); }, 700); return Promise.resolve();
    }
    pause() { if (this.on) { this.on = false; playing--; clearTimeout(this.t); } }
  });
  vi.stubGlobal('fetch', () => Promise.resolve({ blob: () => null }));
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

function solve() {
  const key = TM().roundKey;
  for (let i = 0; i < 30 && TM().roundKey === key && $('#card').hidden; i++) { TM().dbg.solveForTest(); expect(playing).toBeLessThanOrEqual(1); vi.advanceTimersByTime(2500); }
  expect(TM().roundKey !== key || !$('#card').hidden, 'solved ' + key).toBe(true);
}

function solveTo(stage) { for (let i = 0; i < 20 && TM().stage !== stage; i++) { TM().dbg.solveForTest(); wait(); } expect(TM().stage).toBe(stage); }

describe('Treasure Map', () => {
  it.each(['en', 'he', 'es'])('all 42 rounds, 7 cards and the end, in %s', (lang) => {
    load(lang);
    for (let l = 0; l < 7; l++) {
      for (let i = 0; i < 6; i++) { expect(TM().roundKey).toBe(`${l}:${i}`); expect($('#trans').hidden).toBe(true); solve(); }
      expect($('#card').hidden, `card after level ${l + 1}`).toBe(false);
      expect($('#freeBtn')).toBeTruthy();
      if (l < 6) {   // the next level leads (owner 12-27): no card of another game beside it, only the small offer after levels 2, 5, 8
        expect(document.querySelectorAll('#card .primary').length).toBe(1);
        expect($('#card .primary').id).toBe('nextLevelBtn'); expect($('#card .primary').classList.contains('nxt')).toBe(true);
        expect($('#card .cde-nx')).toBe(null); expect($('#card a.txt')).toBe(null);
        expect(document.querySelectorAll('#card a').length).toBe(l % 3 === 1 ? 1 : 0);
      } else expect([...document.querySelectorAll('#card a')].some((a) => /^\/games\/[a-z-]+\//.test(a.getAttribute('href')))).toBe(true);
      if (l < 6) $('#nextLevelBtn').click();
    }
    expect($('#card .cde-end')).toBeTruthy();
    expect(TM().S.done.length).toBe(7);
    expect(TM().S.found.length).toBe(42); expect(new Set(TM().S.found).size).toBe(42);   // always another treasure
    expect(voices).toBe(1);
    $('#freeBtn').click();
    for (let i = 0; i < 14; i++) { expect(TM().roundKey).toBe(`free:${i}`); solve(); }   // and the maps go on
    expect(TM().S.found.length).toBe(56);
  }, 120000);

  it.each([['en', 'Tap and listen', 'Hear it again'], ['he', 'לחצו והקשיבו', 'לשמוע שוב'], ['es', 'Toca y escucha', 'Escuchar otra vez']])('the first screen (%s) has one large button that says what to do; after listening the places glow once', (lang, first, again) => {
    load(lang);
    expect([$('#bar').className, $('#hearText').textContent, $('#hearText').hidden, $('#hear').classList.contains('call')]).toEqual(['listen', first, false, true]);
    expect([...document.querySelectorAll('#bar button')].filter((b) => !b.hidden).map((b) => b.id)).toEqual(['hear', 'words']);
    $('#hear').click();
    expect([$('#hearText').textContent, $('#hear').classList.contains('call'), $('#help').hidden]).toEqual([again, false, false]);
    expect(document.querySelectorAll('.hint').length).toBe(0);
    vi.advanceTimersByTime(750); expect(document.querySelectorAll('.node.hint').length).toBe(Object.keys(TM().R.map.places).length);
    vi.advanceTimersByTime(1600); expect(document.querySelectorAll('.hint').length).toBe(0);
  });

  it('a page opened again in level 4 starts with the same button; after it the next crossings glow, not the far ones', () => {
    localStorage.clear(); localStorage.setItem('cde_tm', JSON.stringify({ lvl: 3, rd: 0, done: [0, 1, 2], seed: 3, found: [] })); load('en', true);
    expect([$('#bar').className, $('#hearText').textContent, $('#step'), $('#hands').hidden]).toEqual(['listen', 'Tap and listen', null, true]);
    $('#hear').click(); expect([$('#bar').className, $('#hearText').hidden, $('#hands').hidden]).toEqual(['', true, false]); expect($('#step')).toBeTruthy();
    vi.advanceTimersByTime(4 * 700 + 100);
    const m = TM().R.map, near = [0, 1, 2, 3].map((d) => TM().C.step(m, m.start, d)).filter((n) => n >= 0).sort((a, b) => a - b);
    expect([...document.querySelectorAll('.hint')].map((b) => +b.dataset.n)).toEqual(near);
  });

  it('the level button: "1/6" and the little map can stand alone, the whole name is in its label', () => {
    load('en'); expect($('#lvl').textContent).toBe('Level 1 1/6'); expect($('#lvl .lt').textContent).toBe('Level 1 '); expect($('#lvl').getAttribute('aria-label')).toBe('Level 1, 1/6');
    TM().go(0, true); expect([$('#lvl .lt').textContent, $('#lvl').getAttribute('aria-label')]).toEqual(['New maps', 'New maps']); expect($('#lvl .ic')).toBeTruthy();
  });

  describe('the directions are spoken, not written', () => {
    it('in no listening round of any level can a sentence or the name of a place be read before the first try', () => {
      load('en');
      TM().D.LEVELS.forEach((lv, l) => lv.rounds.forEach((r, i) => {
        if (r.m !== 'a') return;
        for (const seed of [1, 2]) {
          to(l, i, seed);
          expect(TM().shown).toBe(false); expect(readable(), `level ${l + 1} round ${i + 1}`).toEqual([]);
          expect(seen()).not.toMatch(/straight|left|right|bridge|hill|stop|treasure|behind|between/i);
          expect($('#hear').hidden).toBe(false); expect($('#words').hidden).toBe(false);
          expect($('#say').textContent.trim()).toBe(''); if (TM().R.parts.length > 2) expect($('#step')).toBeTruthy();
        }
      }));
    }, 120000);
    it('no translation is offered while the words are hidden', () => { load('he'); to(3, 0); expect($('#tr').hidden).toBe(true); $('#words').click(); expect($('#tr').hidden).toBe(false); });
    it('"show the words" shows them, on this map only', () => {
      load('en'); to(3, 0); $('#words').click();
      expect($('#say').textContent.trim()).toBe(TM().R.parts.map(TM().C.say).join(' ')); expect($('#words').hidden).toBe(true);
      TM().S.rd = 2; TM().go(3); expect(TM().shown).toBe(false); expect(readable()).toEqual([]);
    });
    it('a wrong try shows them', () => {
      load('en'); to(0, 2);
      const R = TM().R, wrong = Object.keys(R.map.places).map(Number).find((n) => n !== R.path[R.done[0]]);
      node(wrong).click();
      expect($('#clue').textContent).toBe(`This is the ${R.map.places[wrong]}.`); expect($('#say').textContent.trim()).toBe(TM().C.say(R.parts[0]));
    });
    it('right steps do not', () => { load('en'); to(3, 0); node(TM().R.path[1]).click(); wait(); expect(TM().at).toBe(1); expect(TM().shown).toBe(false); expect(readable()).toEqual([]); });
    it('with the sound off they are there at once, and also when it is turned off in the middle', () => {
      load('en'); to(3, 0); expect(readable()).toEqual([]); $('#snd').click(); expect(readable().length).toBeGreaterThan(0);
      TM().S.rd = 2; TM().go(3); expect(TM().shown).toBe(true); expect($('#say').textContent).toMatch(/^Start at the .* Go straight\. Turn right at the /);
    });
    it('when a clip cannot be played they show by themselves', () => { broken = true; load('en'); expect(readable()).toEqual([]); $('#hear').click(); wait(100); expect(TM().shown).toBe(true); expect($('#say').textContent).toMatch(/^Go to the [a-z ]+\./); });
    it('before anything was heard, the first tap on the map says the way and is not judged', () => {
      load('en'); const R = TM().R, wrong = Object.keys(R.map.places).map(Number).find((n) => n !== R.path[R.done[0]]);
      node(wrong).click(); expect(plays).toEqual([name(TM().src(TM().C.say(R.parts[0])))]); expect(TM().miss).toBe(0); expect(TM().shown).toBe(false);
    });
  });

  it('the small speaker says the direction he is at, one bead for each', () => {
    load('en'); to(4, 2); const R = TM().R, say = (i) => name(TM().src(TM().C.say(R.parts[i]))); expect(document.querySelectorAll('.beads i').length).toBe(R.parts.length);
    $('#step').click(); expect(plays.pop()).toBe(say(1)); wait();
    node(R.path[1]).click(); wait(); $('#step').click(); expect(plays.pop()).toBe(say(2)); expect(document.querySelectorAll('.beads .did').length).toBe(2);
  });

  it('a wrong turn is named, he comes back, and the direction is said again', () => {
    load('en'); to(3, 0); const R = TM().R, k = R.path.indexOf(+Object.keys(R.map.places).find((n) => R.map.places[n] === R.parts[2].p));
    while (TM().at < k) { node(R.path[TM().at + 1]).click(); wait(); }
    plays.length = 0; const right = TM().C.step(R.map, TM().cur, 1);
    node(right).click(); wait();
    expect(plays).toEqual(['you-turned-right', name(TM().src(TM().C.say(R.parts[2])))]);
    expect([TM().cur, TM().at, TM().face]).toEqual([R.path[k], k, 0]);
    solve();
  });

  it('tapping everything does not win: the third wrong try brings another map, and nothing is lost', () => {
    load('en'); to(0, 3); TM().S.found.push('ball');
    const first = JSON.stringify(TM().R.map); $('#words').click();
    for (let i = 0; i < 3; i++) { const R = TM().R, bad = Object.keys(R.map.places).map(Number).find((n) => n !== R.path[R.done[0]]); node(bad).click(); wait(4000); }
    expect(JSON.stringify(TM().R.map)).not.toBe(first); expect(TM().roundKey).toBe('0:3'); expect(TM().miss).toBe(0); expect(TM().S.found).toEqual(['ball']); expect(TM().shown).toBe(false);
  });

  it('the pirate walks exactly as told, also into the pond, and comes out again', () => {
    load('en'); let tried = 0;
    for (let seed = 1; seed < 40 && !tried; seed++) {
      to(2, 1, seed); const m = TM().R.map, C = TM().C; let n = m.start, k = 0;
      while ((n = C.step(m, n, 0)) >= 0 && n !== m.pond) k++;
      if (n < 0) continue;
      tried++; plays.length = 0;
      for (let i = 0; i <= k; i++) { $('#tray [data-w="go straight"]').click(); if (i < k) wait(1500); }
      wait(600); expect($('#clue').textContent).toBe('You are in the water!'); expect(document.querySelector('#fx .splash')).toBeTruthy();
      wait(); expect(plays.filter((p) => p === 'you-are-in-the-water').length).toBe(1); expect(plays.filter((p) => p === 'w-go-straight').length).toBe(k + 1);
      expect(TM().cur).not.toBe(m.pond); expect(TM().miss).toBe(0);
    }
    expect(tried).toBe(1);
  });

  it('a street that is not there, a stop in the wrong place: said in English, and he waits for the next word', () => {
    load('en'); to(3, 1); $('#tray [data-w="stop"]').click(); wait(); expect(plays.slice(-2)).toEqual(['w-stop', 'there-is-no-treasure-here']);
    to(2, 1); $('#tray [data-w="cross the bridge"]').click(); wait(); expect(plays.slice(-2)).toEqual(['w-cross-the-bridge', 'there-is-no-bridge-here']); expect($('#told').textContent).toBe('Cross the bridge.');
    solve();
  });

  it('telling the way: on the chest, the chest wiggles at once and "stop" glows only after a quiet while (the child who knows the word is not shown it); walked past it with no turn to come back, the chest wiggles and the button to start again glows', () => {
    load('en'); TM().setPace(60, 60);
    for (const [lvl, rd] of [[2, 1], [3, 1], [4, 1]]) {
      // level 3 round 2: a map where the street goes on past the chest (not into the pond)
      for (let seed = 3; seed < 60; seed++) { to(lvl, rd, seed); const m = TM().R.map, x = TM().C.step(m, TM().R.path.at(-1), TM().R.map.face); if (lvl !== 2 || (x >= 0 && x !== m.pond)) break; }
      const R = TM().R, goal = R.path[R.path.length - 1], way = TM().C.tell(R.map, R.map.start, R.map.face, goal, TM().C.tiles(R));
      for (const w of way.slice(0, -1)) { $(`#tray [data-w="${w}"]`).click(); wait(1500); }
      expect(TM().cur, `${lvl}:${rd}`).toBe(goal);
      expect($('#goal').classList.contains('wig'), `${lvl}:${rd} chest wiggles`).toBe(true);
      expect(document.querySelectorAll('.hint').length, `${lvl}:${rd} nothing glows yet`).toBe(0);
      wait(2600);
      expect($('#tray [data-w="stop"]').classList.contains('hint'), `${lvl}:${rd} stop glows after a quiet while`).toBe(true);
      expect(document.querySelectorAll('#tray .hint').length).toBe(1);
      $('#goal').classList.remove('wig');
      if (lvl === 2) {   // no turn tiles: "go straight" takes him past, and only the button brings him back
        expect(TM().C.step(R.map, goal, TM().face)).not.toBe(R.map.pond);
        $('#tray [data-w="go straight"]').click(); wait(1500);
        expect(TM().cur).not.toBe(goal);
        expect($('#goal').classList.contains('wig')).toBe(true);
        expect($('#again').classList.contains('hint')).toBe(true);
        expect($('#tray [data-w="stop"]').classList.contains('hint')).toBe(false);
        $('#again').click(); expect($('#again').classList.contains('hint')).toBe(false);
        // back on the chest, and away again before the quiet while is over: the glow that was on its way does not come
        $('#tray [data-w="go straight"]').click(); wait(1500);
        for (let i = 0; i < 6 && TM().cur !== goal; i++) { $('#tray [data-w="go straight"]').click(); wait(1500); }
        expect(TM().cur).toBe(goal);
        $('#again').click(); wait(3000);
        expect(document.querySelectorAll('.hint').length).toBe(0);
      }
    }
  });

  it('"behind" with one chest in sight: it stands on the outer side, never in the gap between the two places', () => {
    load('en');
    for (let seed = 1; seed <= 12; seed++) {
      to(1, 1, seed);
      expect(TM().R.scene.goal.prep).toBe('behind');
      const mid = (e) => parseFloat(e.style.left) + parseFloat(e.style.width) / 2;
      const [a, b] = [...document.querySelectorAll('#close .big')].map(mid).sort((p, q) => p - q), c = mid($('#close .chest'));
      expect(c < a || c > b, `seed ${seed}: chest ${c} between ${a} and ${b}`).toBe(true);
    }
  });

  it('the close-up by words: a wrong place is named, "next to" is right for a chest between two places', () => {
    load('en'); to(1, 5); const g = TM().R.scene.goal; expect(g.prep).toBe('between'); expect(readable().length).toBe(2);   // the two place tiles
    const t = (w) => $(`#tray [data-w="${w}"]`).click();
    t('behind'); expect($('#told').textContent).toMatch(/^Look behind /); t(`the ${g.p[0]}`); expect($('#told').textContent).toBe(`Look behind the ${g.p[0]}.`); wait();
    expect(plays.slice(-1)).toEqual([`this-is-behind-the-${g.p[0].replace(' ', '-')}`]);
    t('next to'); t(`the ${g.p[1]}`); wait(1500); expect($('#bar').classList.contains('done')).toBe(true); wait();
  });

  it('left and right on request, for every way he looks', () => {
    load('he'); for (const [l, r] of [[3, 0], [4, 0], [5, 0]]) {
      to(l, r); expect($('#hand-left').hidden).toBe(true); $('#hands').click(); expect($('#hand-left').hidden).toBe(false);
      expect(+$('#hand-left').dataset.d).toBe((TM().face + 3) % 4); expect(+$('#hand-right').dataset.d).toBe((TM().face + 1) % 4);
      expect($('#hand-left').textContent).toBe('left');
    }
    to(0, 0); expect($('#hands').hidden).toBe(true);
  });

  it('help never taps for the child: it says the word again, then a few wrong places step back', () => {
    load('en'); to(0, 2); $('#help').click(); expect(document.querySelectorAll('.node.off').length).toBe(0); wait(); $('#help').click();
    const on = [...document.querySelectorAll('#spots .node:not(.off)')].map((b) => +b.dataset.n); expect(on.length).toBe(3); expect(on).toContain(TM().R.path[TM().R.done[0]]); expect(TM().at).toBe(0);
  });

  // jsdom has no layout, but the map is placed by our own arithmetic: feed it the measured world of each screen
  it.each([[320, 330], [320, 519], [390, 600], [768, 760], [1180, 600], [370, 360]])('world %ix%i: every crossing and chest is 44 px to tap, on the picture, and none covers the middle of another', (w, h) => {
    const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, right: w, bottom: h, width: w, height: h });
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(w); vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(h);
    load('he');
    const px = (e) => { const [x, y, W, H] = ['left', 'top', 'width', 'height'].map((k) => parseFloat(e.style[k])); return { x, y, W, H, r: x + W, b: y + H, cx: x + W / 2, cy: y + H / 2 }; };
    for (const [l, r] of [[0, 0], [1, 0], [2, 4], [3, 0], [4, 2], [5, 4], [6, 2]]) {
      to(l, r, 9);
      const check = (els) => { const q = els.map(px); q.forEach((a, i) => {
        expect(a.W).toBeGreaterThanOrEqual(43.9); expect(a.H).toBeGreaterThanOrEqual(43.9);
        expect(a.cx).toBeGreaterThan(0); expect(a.cx).toBeLessThan(w); expect(a.cy).toBeGreaterThan(56); expect(a.cy).toBeLessThan(h);
        q.forEach((c, j) => { if (i !== j) expect(a.cx > c.x && a.cx < c.r && a.cy > c.y && a.cy < c.b, `level ${l + 1} ${i} under ${j}`).toBe(false); });
      }); };
      check([...document.querySelectorAll('.node')]);
      if (TM().R.scene) { solveTo('scene'); check([...document.querySelectorAll('.hit')]); for (const e of document.querySelectorAll('.big, .chest')) { const a = px(e); expect(a.x).toBeGreaterThanOrEqual(-3); expect(a.r).toBeLessThanOrEqual(w + 3); expect(a.y).toBeGreaterThanOrEqual(46); expect(a.b).toBeLessThanOrEqual(h); }
        // behind = beside the wall and half hidden, never standing above the roof ("on the house")
        TM().R.scene.spots.forEach((c, i) => { if (c.prep !== 'behind') return; const q = px(document.querySelectorAll('.chest')[i]), b = px($(`.big[data-place="${c.p[0]}"]`)); expect(q.y).toBeGreaterThan(b.y + b.H * 0.3); expect(q.b).toBeLessThan(b.b); expect(q.x < b.r && q.r > b.x).toBe(true); expect(q.x < b.x || q.r > b.r).toBe(true); });
      }
    }
    rect.mockRestore();
  });

  it('the shelf keeps the treasures over a reload; a broken save starts fresh', () => {
    load('en'); $('#hear').click(); wait(); solve(); solve(); const f = [...TM().S.found];
    load('en', true); expect(TM().roundKey).toBe('0:2'); expect(TM().S.found).toEqual(f);
    $('#shelf').click(); expect([...document.querySelectorAll('.finds .nm')].map((n) => n.textContent)).toEqual([...f].reverse()); plays.length = 0;
    document.querySelector('.finds .fi').click(); expect(plays).toEqual([`you-found-a-${f[1]}`]);
    localStorage.setItem('cde_tm', '{"lvl":99,"found":["<b>"]}'); load('en', true); expect(TM().roundKey).toBe('0:0'); expect(TM().S.found).toEqual([]);
  });
});
