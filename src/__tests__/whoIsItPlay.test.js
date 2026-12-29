// Who Is It? played with its real page and code (no browser): all 48 rounds by tapping tiles and children, in three languages, the
// cards, the endless games, help, wrong taps, the saved level and one sound at a time. The rules and the English: whoIsIt.test.js.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const G = join(process.cwd(), 'public', 'games');
const read = (...p) => readFileSync(join(G, ...p), 'utf8');
let plays, playing, voices, most;

function load(lang, keep) {
  const html = read('who-is-it', 'index.html');
  document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/<script[\s\S]*?<\/script>/g, '');
  window.history.replaceState(null, '', `/games/who-is-it/?lang=${lang}`);
  if (!keep) localStorage.clear();
  delete window.CDE_WAY; delete window.CDE_PLAYING;   // one instance per load, in this language
  const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
  for (const f of ['../cde-l10n.js', '../fit.js', '../next-game.js', '../end-card.js', 'l10n.js', 'core.js', 'art.js', 'game.js']) (0, eval)(read('who-is-it', f));
  state.mockRestore();
  document.dispatchEvent(new Event('DOMContentLoaded'));
}
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const kid = (i) => $(`.kid[data-i="${i}"]`);
const text = () => { const c = document.body.cloneNode(true); c.querySelectorAll('[lang="en"],[hidden],.about,.vh,svg,bdi').forEach((n) => n.remove()); return c.textContent; };
const src = (s) => `/games/who-is-it/audio/${window.WI.C.slug(s)}.mp3`;

beforeEach(() => {
  plays = []; playing = 0; voices = 0; most = 0;
  vi.stubGlobal('Audio', class {
    constructor() { voices++; }
    play() { if (this.on) playing--; this.on = true; playing++; most = Math.max(most, playing); plays.push(this.src); clearTimeout(this.t); this.t = setTimeout(() => { this.on = false; playing--; this.onended?.(); }, 700); return Promise.resolve(); }
    pause() { if (this.on) { this.on = false; playing--; clearTimeout(this.t); } }
  });
  vi.stubGlobal('fetch', () => Promise.resolve({ blob: () => null }));
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

// plays the round that is on by right taps only; what() is called before every tap
function solve(what = () => {}) {
  const id = window.WI.roundId;
  for (let i = 0; i < 90 && window.WI.roundId === id && $('#card').hidden; i++) { what(); window.WI.dbg.stepForTest(); vi.advanceTimersByTime(window.WI.phase === 'build' || window.WI.phase === 'sit' ? 300 : 1200); }
  expect(window.WI.roundId !== id || !$('#card').hidden, `round ${window.WI.roundKey} is not finished: ${window.WI.phase}`).toBe(true);
}

describe('Who Is It?', () => {
  it.each(['en', 'he', 'es'])('all 48 rounds, 8 cards and the end, in %s', (lang) => {
    load(lang);
    const EN = new Set(window.WI.C.clips()), UI = new Set(Object.values(window.CDE_STRINGS.en)), shown = new Set();
    for (let l = 0; l < 8; l++) {
      for (let i = 0; i < 6; i++) {
        expect(window.WI.roundKey).toBe(`${l}:${i}`);
        expect($('#trans').hidden).toBe(true);
        let n = 0;
        solve(() => {
          for (const s of ['#line', '#say', '#fact']) { const e = $(s); if (e && e.lang === 'en' && e.textContent && !e.querySelector('.gap')) shown.add(e.textContent); }
          if (lang !== 'en' && !$('#tr').hidden && ++n < 4) { $('#tr').click(); expect($('#trans').textContent.length).toBeGreaterThan(1); $('#tr').click(); expect($('#trans').hidden).toBe(true); }
          if (lang === 'en') expect($('#tr').hidden).toBe(true);
        });
      }
      expect($('#card').hidden, `card after level ${l + 1}`).toBe(false);
      expect($('#listenBtn')).toBeTruthy();   // the second way to play, open from the first card on
      if (l < 7) {   // the next level leads: no card of another game beside it, only the small offer after levels 2, 5, 8
        expect($$('#card .primary').map((b) => b.id)).toEqual(['nextLevelBtn']); expect($('#nextLevelBtn').classList.contains('nxt')).toBe(true);
        expect($('#card .cde-nx')).toBe(null); expect($('#card a.txt')).toBe(null);
        expect($$('#card a').length).toBe(l % 3 === 1 ? 1 : 0);
      } else {
        expect($$('#card a').some((a) => /^\/games\/[a-z-]+\//.test(a.getAttribute('href')))).toBe(true);
        expect($$('#card a.txt, #card .cde-row a').length).toBe(1);
        expect($('#card [data-kdm-primary]').id).toBe('askBtn'); expect($$('#card .primary').length).toBe(1);   // the game without end leads, as in Robot Chef
        for (const m of ['ask', 'listen', 'tell']) expect($$(`#${m}Btn`).length, m).toBe(1);
      }
      if (lang === 'he') expect(text().replace(/Children Do English/g, '').match(/[A-Za-z]{2,}/g)).toBe(null);
      if (l < 7) $('#nextLevelBtn').click();
    }
    expect($('#card .cde-end')).toBeTruthy(); expect(window.WI.S.done.length).toBe(8);
    expect(voices).toBe(1); expect(most).toBe(1);
    // whatever stood on the screen as English was one whole recorded sentence, or two of them
    const loose = [...shown].filter((s) => !EN.has(s) && !UI.has(s) && !(s.match(/[^.?!]+[.?!]/g) || []).every((x) => EN.has(x.trim())));
    expect(loose).toEqual([]); expect(shown.size).toBeGreaterThan(60);
    expect(plays.filter((p) => !p.startsWith('/games/who-is-it/audio/'))).toEqual([]);
  }, 240000);

  it('opens in play: no menu, the children and the tiles are there, the first question is answered after two taps and a colour', () => {
    load('en');
    expect($('#menu')).toBe(null); expect($('#card').hidden).toBe(true); expect($$('.kid').length).toBe(6);
    const { R } = window.WI, her = R.g === 'she' ? 'her' : 'his';
    expect($('#say').textContent).toBe(window.WI.C.intro(R.g)); expect($('#line').textContent).toMatch(/^Is +\?$/);
    const at = (w) => $(`#tray .t[data-w="${w}"]`).click();
    at(her); expect(plays).toEqual([src('x').replace('x.mp3', `w-${her}.mp3`)]);
    at('shirt'); at('red');
    expect($('#line').textContent).toBe(`Is ${her} shirt red?`); expect(plays.at(-1)).toBe(src(`Is ${her} shirt red?`));   // the last word is heard in its sentence, once
    vi.advanceTimersByTime(750);
    const a = R.kids[R.who].tc === 'red' ? 'Yes, it is.' : "No, it isn't."; expect($('#say').textContent).toBe(a); expect(plays.at(-1)).toBe(src(a));
  });

  it('the first screen has a large "Tap and listen", also when it opens on a description; the first touch makes it small', () => {
    load('en'); expect($('#hear').textContent).toBe('Tap and listen'); expect($('#bar').classList.contains('first')).toBe(true);
    $('#hear').click(); expect(plays).toEqual([src(window.WI.C.intro(window.WI.R.g))]); expect($('#hear').textContent).toBe(''); expect($('#hear').getAttribute('aria-label')).toBe('Hear it again');
    localStorage.setItem('cde_wi', '{"lvl":6}'); load('he', true); plays = [];
    expect($('#hear').textContent).toBe('לחצו והקשיבו'); $('#hear').click(); expect(plays).toEqual([src(window.WI.R.lines[0])]);
  });

  it('a description that makes no sound shows its words', async () => {
    load('en'); vi.stubGlobal('Audio', class { play() { return Promise.reject(new DOMException('no', 'NotAllowedError')); } pause() {} });
    window.WI.go(6); vi.advanceTimersByTime(500); await Promise.resolve(); await Promise.resolve();
    expect($('#panel').textContent).toContain(window.WI.R.lines[0]);
  });

  it.each([['en', 'Tap the words and ask'], ['he', 'לחצו על המילים ושאלו'], ['es', 'Toca las palabras y pregunta']])('the first screen says what to do, in %s, beside the English that is seen and heard', (lang, todo) => {
    load(lang);
    expect($('#sayRow').textContent).toContain(todo); expect($('#say').textContent).toBe(window.WI.C.intro(window.WI.R.g)); expect($('#say').lang).toBe('en');
    expect($('#pick').hidden).toBe(false); expect($('#pick').lang).toBe(lang);
    $('#hear').click(); expect(plays).toEqual([src(window.WI.C.intro(window.WI.R.g))]); vi.advanceTimersByTime(3000);
    kid(window.WI.on[0]).click(); expect($('#pick').hidden).toBe(true);   // "First ask a question." takes its place
    solve(() => { if (window.WI.phase !== 'build') expect($('#pick').hidden).toBe(true); }); expect($('#pick').hidden).toBe(false);
  });

  it('level 1: the children sit down by themselves in rounds 1 and 2, from round 3 on the player does it; level 2 goes on like that', () => {
    load('en'); const by = {};
    for (let i = 0; i < 12; i++) { const k = window.WI.roundKey; by[k] = false; solve(() => { if (window.WI.phase === 'sit') by[k] = true; }); if (!$('#card').hidden) { $('#nextLevelBtn').click(); } }
    expect(by).toEqual({ '0:0': false, '0:1': false, '0:2': true, '0:3': true, '0:4': true, '0:5': true, '1:0': true, '1:1': true, '1:2': true, '1:3': true, '1:4': true, '1:5': true });
  });

  it.each(['en', 'he', 'es'])('a wrong Is / Does: a word the hint names stands on the line (%s)', (lang) => {
    load(lang); window.WI.go(3); vi.advanceTimersByTime(3000);
    const hint = (first, aux) => { window.WI.go(3); vi.advanceTimersByTime(3000); $(`#tray .t-${first}`).click(); $(`#tray .t[data-w="${aux}"]`).click(); expect($('#say').textContent.length).toBeGreaterThan(20); return [/have/.test($('#say').textContent), /have/.test($('#line').textContent)]; };
    expect(hint('have', 'Is')).toEqual([true, true]); expect(hint('feel', 'Does')).toEqual([false, false]);
  });

  it('the wrong he / she, or Is for Does: the tile stays out, the game says why', () => {
    load('en');
    const { R } = window.WI, no = R.g === 'she' ? 'his' : 'her';
    $(`#tray .t[data-w="${no}"]`).click();
    expect(window.WI.P.sub).toBeUndefined(); expect(plays).toEqual([src(window.WI.C.intro(R.g))]); expect(window.WI.wrong).toBe(1);
    expect($('#say').innerHTML).toBe(`<s>${no}</s> ${window.WI.C.intro(R.g)}`);   // seen too, not only heard
    window.WI.go(3); vi.advanceTimersByTime(3000);
    $('#tray .t-have').click(); $('#tray .t[data-w="Is"]').click();
    expect(window.WI.P.aux).toBeUndefined(); expect($('#say').textContent).toMatch(/other word/); expect(plays.at(-1)).toMatch(/w-is\.mp3$/);
  });

  const toSit = () => { window.WI.go(2); vi.advanceTimersByTime(4000); for (let i = 0; i < 20 && window.WI.phase !== 'sit'; i++) { window.WI.dbg.stepForTest(); vi.advanceTimersByTime(700); } expect(window.WI.phase).toBe('sit'); };
  const stays = () => window.WI.on.filter((i) => window.WI.C.outcome(Q(), window.WI.R.kids[i]) === window.WI.C.outcome(Q(), window.WI.R.kids[window.WI.R.who]));
  const Q = () => window.WI.C.all(window.WI.R.L, window.WI.R.rows, window.WI.R.g).find((x) => window.WI.C.text(x, window.WI.R.L) === $('#line').textContent);

  it('a tap on a child who fits: "She has long red hair. She stays.", and the child stays', () => {
    load('en'); toSit();
    const i = stays()[0], K = window.WI.R.kids[i], n = window.WI.on.length, S = K.g === 'he' ? 'He' : 'She';
    kid(i).click();
    expect($('#fact').textContent).toMatch(new RegExp(`^${S} .+\\. ${S} stays\\.$`)); expect(kid(i).classList.contains('out')).toBe(false); expect(window.WI.on.length).toBe(n);
    vi.advanceTimersByTime(800); expect(plays.at(-1)).toBe(src(`${S} stays.`));
  });

  it('tapping every child, again and again, does not finish a round: it comes once more with new children, then goes on', () => {
    load('en'); toSit();
    const key = window.WI.roundKey;
    for (let k = 0; k < 40 && window.WI.roundKey === key; k++) {
      if (window.WI.phase === 'sit') { stays().forEach((i) => kid(i).click()); $$('.kid').forEach((b) => b.click()); } else window.WI.dbg.stepForTest();
      vi.advanceTimersByTime(1500);
    }
    expect(window.WI.roundKey).toBe(key + '+'); expect($('#say').textContent).toBe('One more like this!'); expect(window.WI.S.round).toBe(0);
    solve(); expect(window.WI.roundKey).toBe('2:1');   // nobody is held for ever
    window.WI.go(6); vi.advanceTimersByTime(5000);
    $$('.kid').filter((_, i) => i !== window.WI.R.who).forEach((b) => b.click()); kid(window.WI.R.who).click(); vi.advanceTimersByTime(5000);
    expect(window.WI.roundKey).toBe('6:0+');
  }, 60000);

  it('a tap on a child before a question only asks for a question', () => {
    load('en'); kid(0).click();
    expect($('#say').textContent).toBe('First ask a question.'); expect(window.WI.wrong).toBe(0); expect($$('.kid.win').length).toBe(0);
  });

  it('listening: the words are hidden until asked for; the wrong child says what is true and sits down', () => {
    load('en'); window.WI.go(0, 'listen'); vi.advanceTimersByTime(3000);
    const { R } = window.WI;
    expect(plays.slice(0, 2)).toEqual(R.lines.slice(0, 2).map(src)); expect($('#panel').textContent).not.toContain(R.lines[0]);
    const i = R.kids.findIndex((k, n) => n !== R.who); kid(i).click();
    expect($('#say').textContent).toBe(window.WI.C.against(R.kids[i], R)); expect(kid(i).classList.contains('out')).toBe(true);
    $('#showBtn').click(); expect($('#panel').textContent).toContain(R.lines[0]);
    kid(R.who).click(); expect(kid(R.who).textContent).toBe("That's me!"); expect($$('.kid:not(.out)').length).toBe(1);
    vi.advanceTimersByTime(4000); expect(window.WI.roundKey).toBe('free-listen:1');
  });

  it('telling: a sentence that is not true of the child is put right, a true one sends the others down', () => {
    load('en'); window.WI.go(7); vi.advanceTimersByTime(500);
    const { R, C } = window.WI, W = R.kids[R.who], q = C.all(R.L, R.rows, R.g).find((x) => !C.holds(x, W));
    const tapAll = (x) => { for (const [k, v] of [['sub', x.sub], ['aux', x.aux], [x.k, x.a], ['col', x.col], ['item', x.item], ['len', x.len], ['hc', x.hc]]) if (v) $(`#tray .t[data-k="${k}"][data-w="${v}"]`).click(); };
    expect(kid(R.who).classList.contains('mark')).toBe(true);
    tapAll(q); expect($('#line').textContent).toBe(C.text(q, R.L)); vi.advanceTimersByTime(2000);
    expect($('#say').textContent).toBe(C.fact(W, q)); expect($$('.kid.out').length).toBe(0); expect(window.WI.phase).toBe('build');
    tapAll(C.all(R.L, R.rows, R.g).find((x) => C.holds(x, W))); vi.advanceTimersByTime(9000);
    expect($$('.kid.out').length).toBeGreaterThan(0); expect(kid(R.who).classList.contains('out')).toBe(false);
  });

  it('the endless games go on and on, from what has been learnt', () => {
    load('en');
    for (const m of ['ask', 'listen', 'tell']) { window.WI.go(0, m); for (let i = 0; i < 9; i++) { expect(window.WI.roundKey).toBe(`free-${m}:${i}`); if (m === 'listen') expect(window.WI.R.lines.join(' ')).not.toMatch(/hair|glasses|happy|sad|angry|tired|surprised/); solve(); } }
    load('en', true); expect(window.WI.S.free).toBe('tell');
  }, 120000);

  it('help: the sound of a missing word, then its first letter; no tile is tapped or marked. A pause brings the same.', () => {
    load('en'); $(`#tray .t[data-k="noun"]`).click(); vi.advanceTimersByTime(800);
    const tray = $('#tray').innerHTML, line = $('#line').textContent;
    $('#help').click(); expect(plays.at(-1)).toMatch(/\/w-(his|her|red|blue|green|yellow|white|shirt|hat)\.mp3$/); expect($('.letter')).toBe(null); const said = plays.at(-1);
    $('#help').click(); expect(said).toContain(`/w-${$('.letter').textContent}`);
    expect($('#tray').innerHTML).toBe(tray); expect($('#line').textContent).toBe(line);
    load('en'); $(`#tray .t[data-k="noun"]`).click(); vi.advanceTimersByTime(21000); expect(plays.length).toBeGreaterThan(1); vi.advanceTimersByTime(21000); expect($('.letter')).toBeTruthy();
    const n = plays.length; vi.advanceTimersByTime(90000); expect(plays.length).toBe(n);
  });

  it('the level list in the middle of an answer: closing it goes on, choosing a level starts that level', () => {
    load('en'); const { R } = window.WI, tap = () => { const q = window.WI.C.best(window.WI.C.all(R.L, R.rows, R.g), window.WI.on.map((i) => R.kids[i]), R.kids[R.who]); [['sub', q.sub], ['noun', q.noun], ['col', q.a]].forEach(([k, v]) => $(`#tray .t[data-k="${k}"][data-w="${v}"]`).click()); };
    for (const wait of [100, 800, 1500, 1900]) {
      load('en'); const w = window.WI; Object.assign(R, w.R); tap(); vi.advanceTimersByTime(wait); const key = w.roundKey;
      $('#lvl').click(); expect($$('#card [data-lvl]').length).toBe(8); vi.advanceTimersByTime(30000); expect($('#card').hidden).toBe(false); expect(w.roundKey).toBe(key);
      $('#closeBtn').click(); vi.advanceTimersByTime(700); solve(); expect(w.roundKey, `after ${wait} ms`).toBe('0:1');
    }
    // the last question is answered and the others are about to sit down: the round must not end behind the list
    for (let i = 0; i < 200 && !(window.WI.on.length === 1 && window.WI.phase === 'talk'); i++) { window.WI.dbg.stepForTest(); vi.advanceTimersByTime(100); }
    const key = window.WI.roundKey; $('#lvl').click(); vi.advanceTimersByTime(30000); expect($('#card').hidden).toBe(false); expect(window.WI.roundKey).toBe(key);
    $('#closeBtn').click(); vi.advanceTimersByTime(5000); expect(window.WI.roundKey).not.toBe(key);
    $('#lvl').click(); $('#card [data-lvl="4"]').click(); expect(window.WI.roundKey).toBe('4:0'); expect($('#tray').hasAttribute('inert')).toBe(false); solve();
  }, 60000);

  it('the pause card and the level list offer another game; the bar leaves room for the pause button', () => {
    load('en');
    expect(document.documentElement.classList.contains('cde-play')).toBe(true);
    $('#cdePause').click(); expect($('#cdeCard .cde-nx a').getAttribute('href')).toMatch(/^\/games\/(?!who-is-it)[a-z-]+\/$/); $('#cdeCard .cde-on').click();
    $('#lvl').click(); expect($('#card .cde-nx a').getAttribute('href')).toMatch(/^\/games\/(?!who-is-it)[a-z-]+\/$/);
    expect(read('who-is-it', 'index.html')).toMatch(/\.top\{[^}]*right:66px/);
  });

  it('a broken or old save never stops the game', () => {
    for (const bad of ['{', '{"lvl":99}', '{"lvl":2,"round":77,"done":[1,1,55],"free":"zzz"}', '"x"', 'null', '{"lvl":1,"done":"no"}']) {
      localStorage.clear(); localStorage.setItem('cde_wi', bad); load('en', true);
      expect($$('.kid').length, bad).toBeGreaterThan(5); expect(window.WI.S.done.length).toBeLessThan(2); expect(window.WI.S.round).toBe(0);
    }
  });

  it('sound off: no clip plays, rounds still go on, and a description shows its words', () => {
    load('en'); $('#snd').click(); solve(); expect(plays).toEqual([]); expect(window.WI.roundKey).toBe('0:1');
    window.WI.go(6); vi.advanceTimersByTime(3000); expect($('#panel').textContent).toContain(window.WI.R.lines[0]); solve(); expect(plays).toEqual([]);
    window.WI.go(0); $('#snd').click(); window.WI.dbg.stepForTest(); window.WI.dbg.stepForTest(); window.WI.dbg.stepForTest(); vi.advanceTimersByTime(800); $('#snd').click(); solve(); expect(window.WI.roundKey).toBe('0:1');   // switched off in the middle of an answer
  }, 60000);
});
