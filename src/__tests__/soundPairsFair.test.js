// Sound Pairs (review 01-02). The end card always told the site the run went well (CDE_END good:true), so a child who guessed
// through 56 rounds was never offered an easier next game, though the sibling games send the real result. And the game's own
// words held body parts (back, mouth, feet, heel, cheek) and a weapon (tank), against the rule for what reaches a child.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { BODY } from '../../e2e/lib/game-checks.mjs';

const DIR = join(process.cwd(), 'public', 'games', 'sound-pairs');
const SRC = readFileSync(join(DIR, 'game.js'), 'utf8');
const L10N = readFileSync(join(DIR, 'l10n.js'), 'utf8');
const NEVER = [...BODY, 'back', 'mouth', 'feet', 'heel', 'cheek', 'chin', 'knee', 'neck', 'tank', 'gun', 'sword', 'bomb', 'knife'];

let played, ended;
function load(src, lang) {
  document.body.innerHTML = '<div id="menu"><button id="startBtn"></button></div><div id="app"></div>';
  played = []; ended = [];
  window.Audio = class { constructor(s) { this.src = s; played.push(s); } play() { setTimeout(() => this.onended && this.onended(), 700); return Promise.resolve(); } pause() { this.onended = null; } };
  delete window.CDE_STRINGS; delete window.SP_LEVELS;
  window.CDE_LANG = lang;
  new Function(L10N)();
  window.CDE_T = (k) => { const D = window.CDE_STRINGS; return (D[lang] || {})[k] ?? D.en[k]; };
  window.CDE_LVL = (n, m) => `${n}/${m}`; window.CDE_SCORE = () => {};
  window.CDE_END = (o) => ended.push(o);
  new Function(src)();
  return window.SP_LEVELS;
}
const $ = (s) => document.querySelector(s);
const word = (src) => src.split('/').pop().replace(/\.mp3.*$/, '');
// the whole run through the real buttons: every level, every round right, or wrong on the rounds `wrong` picks. Since 01-02 a
// level that is not passed is played once more, and the run ends at a level that is not passed twice.
function run(levels, wrong) {
  $('#startBtn').click();
  for (let l = 0, guard = 0; l < levels.length && !ended.length && guard < 40; guard++) {
    for (let r = 0; !$('#app .card'); r++) {
      if ($('#teachGo')) $('#teachGo').click();
      vi.advanceTimersByTime(260);
      const t = word(played[played.length - 1]), w = wrong(l, r);
      [...document.querySelectorAll('#app .opts:not(.teach) .opt')].find((o) => (o.dataset.word === t) !== w).click();
      for (let i = 0; i < 80 && $('#app .opt.ok') && !$('#app .card'); i++) vi.advanceTimersByTime(100);
    }
    const nx = [...document.querySelectorAll('#app .card .primary')].find((b) => /level|שלב|nivel/i.test(b.textContent) && b.id !== 'tryAgain');
    if (nx) { nx.click(); l++; } else if ($('#tryAgain')) $('#tryAgain').click();
  }
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Sound Pairs: no body-part word and no weapon in any level, any language', () => {
  it.each([['en', SRC], ['he', SRC], ['es', SRC]])('%s', (lang, src) => {
    const bad = load(src, lang).flatMap((l) => l.pairs.flat()).filter((w) => NEVER.includes(w));
    expect(bad).toEqual([]);
  });
});

describe('Sound Pairs: the end card sends the real result', () => {
  it.each([['en'], ['he'], ['es']])('%s: every round right is a good run; a coin-flip run (half wrong) is not', (lang) => {
    let lv = load(SRC, lang); run(lv, () => false);
    expect(ended).toHaveLength(1); expect(ended[0].good).toBe(true);
    lv = load(SRC, lang); run(lv, (l, r) => r % 2 === 0);
    expect(ended).toHaveLength(1); expect(ended[0].good).toBe(false);
  });
  it('a few misses (one a level) still count as a good run', () => {
    const lv = load(SRC, 'en'); run(lv, (l, r) => r === 3);
    expect(ended[0].good).toBe(true);
  });
});
