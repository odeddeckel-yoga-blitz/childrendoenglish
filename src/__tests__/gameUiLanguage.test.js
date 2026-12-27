// 12-22 review: under he/es the arcade games still gave their instructions and corrections in English (Category Conveyor's
// "Tap the bin…", "is an ANIMALS word", "SORT NOW"; Spelling Forge's prompt; "LV"/"best" in all three). e2e/language-leak only
// compares the string tables, so text written straight into game.js was invisible to it. This plays each game's real code
// and reads what a child sees: only the word being taught (marked lang="en") may be English.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const G = join(process.cwd(), 'public', 'games');
const read = (...p) => readFileSync(join(G, ...p), 'utf8');
let drawn;

function load(game, lang) {
  const html = read(game, 'index.html');
  document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/<script[\s\S]*?<\/script>/g, '');
  window.history.replaceState(null, '', `/?lang=${lang}`);
  localStorage.clear();
  localStorage.setItem('cde_arcade', JSON.stringify({ 'category-conveyor': { best: 50 }, 'word-zapper': { best: 50 } }));
  localStorage.setItem('childrendoenglish-spelling-forge', JSON.stringify({ best: 50 }));
  delete window.CDE_END; delete window.CDE_TOPICS;
  const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');   // as on the page: deferred scripts, then DOMContentLoaded
  const own = [...html.matchAll(/<script src="(\.[^"]+)" defer>/g)].map((m) => m[1]).filter((s) => !/end-card|word-audio|next-game/.test(s));
  window.CDE_WAY = { topic() {}, topicNow: () => '', topicsOf: () => [], topicName: () => '' };   // the pause and next-game cards have their own test
  for (const src of own) (0, eval)(read(game, src));
  state.mockRestore();
  document.dispatchEvent(new Event('DOMContentLoaded'));
}

// text of an element without the taught English word and without its gloss
function ui(id) {
  const el = document.getElementById(id).cloneNode(true);
  el.querySelectorAll('[lang="en"]').forEach((n) => n.remove());
  return el.textContent;
}
const ENGLISH = /\b(the|tap|wait|for|letter|letters|look|picture|photo|is|it|was|sort|now|listen|closely|word|words|level|lv|best|shield|slipped|place|right|forge|bins?|reached)\b/i;
const leaks = (lang, text) => (lang === 'he' ? /[A-Za-z]/ : ENGLISH).test(text);
const expectLocal = (lang, where, text) => {
  expect(text.trim().length, `${where} is empty`).toBeGreaterThan(0);
  expect(text, `${where}: undefined string or unfilled slot`).not.toMatch(/undefined|null|\{\w+\}/);
  expect(leaks(lang, text), `${where} in ${lang}: "${text}"`).toBe(false);
};

beforeEach(() => {
  drawn = [];
  const grad = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get: (t, k) => k in t ? t[k] : k === 'fillText' ? (s) => drawn.push(String(s)) : k === 'measureText' ? () => ({ width: 10 })
      : /Gradient$/.test(String(k)) ? () => grad : () => {},
    set: (t, k, v) => { t[k] = v; return true; },
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe.each(['he', 'es'])('arcade game instructions and corrections in %s', (lang) => {
  it('Category Conveyor: prompt, wait, right, wrong, tricky, slipped, counters, canvas label, end card', () => {
    load('category-conveyor', lang);
    const { CC } = window, S = CC.dbg.state;
    CC.start();
    expectLocal(lang, 'neutral prompt', ui('feedback'));
    CC.tapBin('animals');
    expectLocal(lang, 'no photo in the zone', ui('feedback'));
    for (const id of ['scorePill', 'levelPill']) expectLocal(lang, id, ui(id));
    for (const b of document.querySelectorAll('.bin')) expectLocal(lang, 'bin aria-label', b.getAttribute('aria-label'));
    const put = (w) => { S.items = [{ id: 1, w, x: document.getElementById('cv').clientWidth / 2, yOff: 0, vy: 0, zoneAt: 0, bounceGlow: 0 }]; };
    const cow = { id: 'cow', en: 'cow', cat: 'animals' };
    put(cow); CC.tapBin('food');
    expectLocal(lang, 'wrong bin', ui('feedback'));
    expect(document.getElementById('feedback').textContent).toContain('cow');   // the taught word stays English
    put(cow); CC.tapBin('animals');
    expectLocal(lang, 'right bin', ui('feedback'));
    for (const id of ['orange', 'lime']) {
      const w = { id, en: id, cat: id === 'orange' ? 'food' : 'colors', tricky: id === 'orange' ? 'fruit' : 'color' };
      put(w); CC.tapBin('animals');
      expectLocal(lang, `tricky ${id}`, ui('feedback'));
    }
    S.streak = 4; S.combo = 4; put(cow); CC.tapBin('animals');
    if (lang === 'he') expectLocal(lang, 'combo toast', ui('combo'));
    vi.advanceTimersByTime(40);
    const labels = drawn.filter((s) => /\p{L}/u.test(s) && s !== 'cow');
    expect(labels.length).toBeGreaterThan(0);
    for (const s of labels) expectLocal(lang, 'canvas label', s);
    // a photo off the end of the belt: the correction, then (no shields left) the end card
    S.shields = 1; S.items = [{ id: 2, w: cow, x: 1e6, yOff: 0, vy: 0, spoken: true, zoneAt: 1, bounceGlow: 0 }];
    vi.advanceTimersByTime(40);
    expectLocal(lang, 'slipped past', ui('feedback'));
    expectLocal(lang, 'end card', ui('overCard'));
  });

  it('Spelling Forge: both prompts, one and several wrong letters, success, counters, button', () => {
    load('spelling-forge', lang);
    const { SF } = window, S = SF.state;
    document.getElementById('startBtn').click();
    expectLocal(lang, 'prompt', ui('statusLine'));
    for (const id of ['levelPill', 'scorePill', 'forgeBtn']) expectLocal(lang, id, ui(id));
    const fill = (wrong) => { S.slots = S.letters.map((ch, i) => ({ ch: i < wrong ? '#' : ch, tile: -1 })); SF.forge(); };
    for (const n of [1, 2]) {
      fill(n);
      expectLocal(lang, `${n} wrong`, ui('statusLine'));
      vi.advanceTimersByTime(900);
    }
    S.autoFilling = false; S.streak = 2;
    fill(0);
    document.querySelectorAll('#statusLine span[dir]').forEach((n) => n.remove());   // the gloss
    expectLocal(lang, 'forged', ui('statusLine'));
    if (lang === 'he') expectLocal(lang, 'combo toast', ui('combo'));
    S.level = 7; S.wordIdx = 0; S.locked = false;
    vi.advanceTimersByTime(2000);
    expectLocal(lang, 'listen-only prompt', ui('statusLine'));
  });

  it('Word Zapper: level and best counters', () => {
    load('word-zapper', lang);
    for (const id of ['scorePill', 'tierPill']) expectLocal(lang, id, ui(id));
  });
});
