// The grammar games as a child plays them, in their real pages: what is said and when, a wrong tap, a level that is not done by
// tapping, the cards, the endless rounds, what is saved, three languages. Sizes and looks: e2e/grammar-games.spec.js.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openGame, closeGame, read, tick } from './helpers/gamePage.js';
import { GRAMMAR_GAMES, seeded, loadBank } from '../../scripts/grammar-sentences.mjs';

vi.setConfig({ testTimeout: 60000 });   // minutes of play on a fake clock
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] }); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); });

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], GR = () => window.GR;
const btn = (o) => $$('#app .opt').find((b) => b.getAttribute('data-opt') === o);
const clip = (s) => `${GR().slug(s)}.mp3`;
function open(game, q = '', lvl = null) { const g = openGame(game, q); GR().setRandom(seeded(4)); if (lvl === null) g.start(); else { g.start(); g.said.length = 0; GR().dbg.startLevel(lvl); } return g; }
const wrongs = () => GR().r.opts.filter((o) => o !== GR().r.a);
async function right() { const k = GR().roundKey; GR().dbg.solveForTest(); for (let i = 0; i < 40 && GR().roundKey === k; i++) await tick(200); }
const LEVELS = Object.fromEntries(GRAMMAR_GAMES.map((g) => [g, loadBank(g).levels.length]));   // three, and four in Am, Is or Are?
const levels = GRAMMAR_GAMES.flatMap((g) => [...Array(LEVELS[g]).keys()].map((l) => [g, l]));
const KEY = { 'where-is-it': 'cde_wi_best', 'pronoun-swap': 'cde_ps_best', 'yesterday-i': 'cde_yi_best', 'am-is-are': 'cde_be_best', 'have-or-has': 'cde_hh_best' };

describe('a round', () => {
  it.each(levels)('%s level %i: nothing marks the answer before the tap; what is said gives nothing away', async (game, lvl) => {
    const g = open(game, '', lvl);
    for (let n = 0; n < 4; n++) {
      await tick(10); const r = GR().r, b = $$('#app .opt');
      expect(b.length).toBe(r.opts.length); expect(b.length).toBeGreaterThanOrEqual(3);
      expect(new Set(b.map((x) => x.className)).size).toBe(1); expect($$('#app .ok, #app .right, #app .no, #app .filled')).toHaveLength(0);
      expect($('.feedback').textContent).toBe(''); expect($$('#app img').map((i) => i.alt).join('')).toBe('');
      const names = b.map((x) => x.getAttribute('aria-label') || x.textContent); expect(new Set(names).size).toBe(b.length);
      if (r.mode === 'pick') expect(names).toEqual(b.map((x, i) => `Picture ${i + 1}`));
      expect(g.said).toEqual(r.mode === 'gap' ? [] : [clip(r.intro)]);   // a gap round is silent: its sentence is the answer
      expect($('#sayBtn').hidden).toBe(r.mode === 'gap');
      g.said.length = 0; await right();
      expect(g.said.slice(0, 1)).toEqual(r.mode === 'pick' ? g.said.slice(0, 1) : [clip(r.full)]);
      if (r.mode === 'pick') expect(g.said, 'the sentence was said already').not.toContain(clip(r.full));
      const next = GR().r; g.said.splice(0, g.said.length, ...(next.mode === 'gap' ? [] : [clip(next.intro)]));
    }
  });

  it.each(levels)('%s level %i: a wrong tap shows and says where that word is right, the child tries again', async (game, lvl) => {
    const g = open(game, '', lvl); await tick(700); g.said.length = 0;
    const r = GR().r, [w1, w2] = wrongs();
    btn(w1).click();
    expect(g.said).toEqual([clip(r.why[w1].say)]);
    expect($('.why .reveal').textContent).toBe(r.why[w1].say); expect($('.why b').textContent.toLowerCase()).toBe(r.why[w1].hl.toLowerCase());
    expect(btn(w1).classList.contains('no')).toBe(true); expect($$('#app .right, #app .ok')).toHaveLength(0); expect($('#nextBtn')).toBeNull();
    btn(w1).click(); expect(g.said).toHaveLength(1);   // the same wrong one again: nothing
    await tick(20000); expect(GR().r).toBe(r);         // it waits for the child
    btn(r.a).click(); expect(btn(r.a).classList.contains('ok')).toBe(true); expect(GR().S.good).toBe(0);   // right now, but not at the first tap: no dot
    for (let i = 0; i < 40 && GR().r === r; i++) await tick(200);
    expect(GR().r).not.toBe(r); expect($$('.dot.done')).toHaveLength(0);
    void w2;
  });

  it.each(levels)('%s level %i: after the second wrong tap the right one is shown, and Next goes on', async (game, lvl) => {
    const g = open(game, '', lvl); await tick(700);
    const r = GR().r; for (const w of wrongs().slice(0, 2)) btn(w).click();
    expect(btn(r.a).classList.contains('right')).toBe(true); expect($('.feedback .reveal').textContent).toBe(r.full);
    if (r.mode === 'gap') expect($('.gap').textContent).toBe(r.a);
    const said = g.said.length; $$('#app .opt').forEach((b) => b.click()); expect(g.said.length).toBe(said);
    await tick(30000); expect(GR().r).toBe(r);
    $('#nextBtn').click(); await tick(3000); expect(GR().r).not.toBe(r); expect(GR().S.good).toBe(0);
  });

  it('never two sounds at once: a new sentence stops the one that is playing, and the next round waits for the end', async () => {
    let now = 0; const over = [], live = new Set();
    open('pronoun-swap'); const P = HTMLMediaElement.prototype, play = P.play; const vol = [];
    P.play = function () { vol.push([...live].filter((c) => !c.paused && !c.ended && c !== this).length); live.add(this); return play.call(this); };
    for (let i = 0; i < 30; i++) {
      const r = GR().r; if (i % 3 === 0) btn(wrongs()[0]).click(); await tick(120); $('#sayBtn').click(); await tick(90); btn(r.a)?.click();
      for (let k = 0; k < 60 && GR().r === r; k++) { await tick(100); }
      if (!GR().r) { ($('#nextLevelBtn') || $('#retryBtn') || $('#keepBtn')).click(); await tick(10); }
    }
    expect(vol.length).toBeGreaterThan(60); expect(vol.every((n) => n === 0)).toBe(true); void now; void over;
  });

  it('a clip that cannot be loaded, or no sound at all: the words are there and the game goes on; no voice of the device', async () => {
    const spoken = vi.fn(); vi.stubGlobal('speechSynthesis', { speak: spoken, cancel() {}, speaking: false });
    open('where-is-it'); HTMLMediaElement.prototype.play = () => Promise.reject(Object.assign(new Error('x'), { name: 'NotSupportedError' }));
    for (let i = 0; i < 5; i++) { expect($('.sent').textContent).toBe(GR().r.s); await right(); }
    expect(GR().S.good).toBe(5); expect(spoken).not.toHaveBeenCalled(); vi.unstubAllGlobals();
  });
});

describe('a level', () => {
  it.each(GRAMMAR_GAMES)('%s: six right first taps fill six dots; every level, stars, the way on, the endless rounds', async (game) => {
    open(game); const N = LEVELS[game];
    for (let lvl = 0; lvl < N; lvl++) {
      expect(GR().S.lvl).toBe(lvl); const keys = [];
      for (let i = 0; i < 6; i++) { expect($$('.dot.done')).toHaveLength(i); keys.push(GR().r.key); await right(); }
      expect(new Set(keys).size, 'a round twice').toBe(6);
      expect($('#app .card')).toBeTruthy(); expect($$('.stars .on')).toHaveLength(3);
      if (lvl < N - 1) {   // the next level leads: no card of another game beside it, only the small offer after level 2
        expect(document.activeElement).toBe($('#nextLevelBtn')); expect($$('#app .card .primary').map((b) => b.className)).toEqual(['primary nxt']);
        expect($('.cde-nx')).toBeNull(); expect($$('#app .card a')).toHaveLength(lvl === 1 ? 1 : 0); $('#nextLevelBtn').click();
      }
    }
    expect($$('#app .cde-end')).toHaveLength(1); expect($$('#app [data-kdm-primary]')).toHaveLength(1); expect($('#keepBtn').hasAttribute('data-kdm-primary')).toBe(true);
    expect($('.cde-end .cde-nx a').getAttribute('href')).toMatch(new RegExp(`^/games/(?!${game})[a-z-]+/$`));
    $('#keepBtn').click(); const seen = new Set(), modes = new Set();
    for (let i = 0; i < 40; i++) { expect(GR().S.free).toBe(true); expect($('.dots')).toBeNull(); seen.add(GR().r.key); modes.add($('.hud-label').textContent); await right(); }
    expect(modes.size).toBe(new Set(GR().LEVELS.map((L) => window.CDE_STRINGS.en[`ask_${L.id}`])).size); expect(seen.size).toBeGreaterThan(20);
  });

  it.each(GRAMMAR_GAMES)('%s: tapping everything does not finish a level; it is offered once more, and the second time with a small offer of an easier game', async (game) => {
    open(game);
    for (let go = 0; go < 2; go++) {
      const most = GR().most();
      for (let i = 0; i < most; i++) {
        expect($('#app .card')).toBeNull(); const r = GR().r;
        for (const o of [...wrongs(), r.a]) { btn(o)?.click(); await tick(50); }
        $('#nextBtn')?.click(); for (let k = 0; k < 60 && GR().r === r; k++) await tick(200);
      }
      expect($('#app .card h2').textContent).toBe('Almost!'); expect($('#nextLevelBtn')).toBeNull(); expect($$('.stars')).toHaveLength(0);
      expect(KEY[game]).toBeTruthy(); expect(localStorage.getItem(KEY[game])).toBeNull();
      const on = $$('#app .card a[href^="/games/"]'); expect(on, 'no other game beside the way on; after the second time one small offer').toHaveLength(go); if (go) expect(on[0].getAttribute('href')).not.toContain(game); expect($('.cde-nx')).toBeNull(); expect(document.activeElement).toBe($('#retryBtn'));
      expect(!!$('.cde-offer')).toBe(go === 1); if (go === 1) expect($('.cde-offer').textContent).toContain('easier');
      $('#retryBtn').click(); expect(GR().S.lvl).toBe(0); expect($$('.dot.done')).toHaveLength(0);
    }
  });

  it('a child who is wrong now and then still finishes, with fewer stars', async () => {
    open('where-is-it'); for (let i = 0; i < 9; i++) { if (i % 3 === 0) { btn(wrongs()[0]).click(); await tick(50); } await right(); }
    expect($('#nextLevelBtn')).toBeTruthy(); expect($$('.stars .on')).toHaveLength(1);
  });

  it('Play goes on at the first level without stars; a level can be picked; a broken save does no harm', async () => {
    localStorage.setItem('cde_yi_best', JSON.stringify({ ed: 2 })); open('yesterday-i'); expect(GR().S.lvl).toBe(1);
    expect($$('#levels .lv').map((b) => !!b.querySelector('svg'))).toEqual([true, false, false]);
    openGame('yesterday-i'); $$('#levels .lv')[2].click(); expect(GR().S.lvl).toBe(2);
    for (const bad of ['x', '[1]', '"a"', 'null', '7']) { localStorage.setItem('cde_yi_best', bad); open('yesterday-i'); expect(GR().S.lvl).toBe(0); for (let i = 0; i < 6; i++) await right(); expect(JSON.parse(localStorage.getItem('cde_yi_best'))).toEqual({ ed: 3 }); }
  });

  it('keyboard: the next round starts on its first button for a child who plays with the keys, and nowhere else', async () => {
    open('yesterday-i'); btn(GR().r.a).focus(); await right(); expect(document.activeElement).toBe($('#app .opt'));
    document.activeElement.blur(); await right(); expect(document.activeElement).toBe(document.body);
  });
});

describe('a finger', () => {
  it.each(GRAMMAR_GAMES)('%s: the shortest word (it, is, on) still has a wide button', (game) => {
    const css = document.createElement('style'); css.textContent = read('grammar.css') + read('sticker.css'); let n = 0;
    document.documentElement.setAttribute('data-page', 'mint'); open(game); document.head.appendChild(css);
    for (let lvl = 0; lvl < LEVELS[game]; lvl++) { GR().dbg.startLevel(lvl); for (const b of $$('#app .toks .opt, #app .chunks .opt')) { n++; expect(parseInt(getComputedStyle(b).minWidth, 10), `level ${lvl + 1}: ${b.textContent}`).toBeGreaterThanOrEqual(44); } }
    document.documentElement.removeAttribute('data-page'); expect(n).toBeGreaterThan(3);
  });
});

describe('lines that break', () => {
  it('Pronoun Swap level 3: the full stop is tied to the last part, in every sentence', () => {
    open('pronoun-swap', '', 2); const seen = new Set(), rnd = seeded(8);
    for (let i = 0; i < 200; i++) {
      GR().dbg.show(GR().LEVELS[2].deal(rnd)); seen.add(GR().r.s); const dot = $$('.chunks .tail').at(-1), end = dot.parentElement;
      expect(dot.textContent).toBe('.'); expect(end.className).toBe('end'); expect(end.firstChild).toBe($$('#app .opt').at(-1)); expect(end.childNodes).toHaveLength(2);
      expect($('.chunks').textContent.replace(/\s/g, '')).toBe(GR().r.s.replace(/[[\]\s]/g, ''));
    }
    expect(seen.size).toBe(12); expect(read('grammar.css')).toMatch(/\.chunks \.end\{display:inline-flex;/);
  });
  it.each(GRAMMAR_GAMES)('%s in Hebrew: a piece of English is one box, so no line can break inside it; an example with an arrow only inside its <bdi dir="ltr">', (game) => {
    const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');   // as in a browser: the scripts first, then the page is translated
    openGame(game, '?lang=he'); state.mockRestore(); document.dispatchEvent(new Event('DOMContentLoaded'));
    expect($('.sub').textContent).toMatch(/[א-ת]/);
    const css = document.head.appendChild(document.createElement('style')); css.textContent = read('grammar.css'); let n = 0;
    const look = () => { for (const b of $$('main [data-l10n] bdi, #app .hud-label bdi, #app .tip bdi')) if (/\s/.test(b.textContent.trim())) { n++; expect(getComputedStyle(b).display, b.textContent).toBe('inline-block'); } };
    // the owner's Pronoun Swap line (2027-01-02) carries "Tom is tall → He is tall" in Hebrew too: isolated, so the arrow points on
    look(); expect($('.sub').innerHTML.replace(/<bdi dir="ltr">[\s\S]*?<\/bdi>/g, '')).not.toContain('→'); $('#startBtn').click(); look();
    if (game !== 'pronoun-swap') expect(n).toBeGreaterThan(0);
  });
});

describe('the rule and the worksheet, from the start screen', () => {
  it.each(GRAMMAR_GAMES)('%s: in Spanish the line is there only when its page is (ES_PAGES in grammar-engine.js)', (game) => {
    const on = /^var ES_PAGES=true;/m.test(read('grammar-engine.js'));
    for (const lang of ['en', 'he', 'es']) { openGame(game, `?lang=${lang}`); expect($('#menu .sheet').hidden, lang).toBe(lang === 'es' && !on); }
  });
});

describe('Hebrew and Spanish', () => {
  it.each(GRAMMAR_GAMES.flatMap((g) => [[g, 'he'], [g, 'es']]))('%s in %s: what to do in the language, the English marked as English', async (game, lang) => {
    openGame(game, `?lang=${lang}`); document.dispatchEvent(new Event('DOMContentLoaded')); GR().setRandom(seeded(4));
    $('#startBtn').click(); const S = window.CDE_STRINGS;
    for (let lvl = 0; lvl < LEVELS[game]; lvl++) {
      GR().dbg.startLevel(lvl); expect($('.hud-label').innerHTML).toBe(new DOMParser().parseFromString(S[lang][`ask_${GR().LEVELS[lvl].id}`], 'text/html').body.innerHTML);
      btn(wrongs()[0]).click();
      const all = $('#app').cloneNode(true); all.querySelectorAll('[lang="en"]').forEach((n) => n.remove());
      if (lang === 'he') expect(all.textContent).not.toMatch(/[A-Za-z]/); else for (const k of ['look', 'level', 'free', `ask_${GR().LEVELS[lvl].id}`]) expect(all.textContent).not.toContain(S.en[k]);
      for (const n of $$('#app [lang="en"]')) expect(n.closest('[dir]').getAttribute('dir')).toBe('ltr');
      expect($('.opt').closest('[lang="en"]')).toBeTruthy();
    }
  });
});
