// Sound Pairs v2 (idea run 8, CDE #1) behind SP_V2_ON in public/games/sound-pairs/game.js:
// a teach step before each contrast's first round, a Spanish-speaker level set built only from clips that exist,
// and the level order per interface language (he-UI: ee-i 45%, a-u 55% = the hardest, so they go last).
// The game script runs in jsdom with Audio mocked and fake timers; the flag is flipped by rewriting the source.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const DIR = join(process.cwd(), 'public', 'games', 'sound-pairs');
const SRC = readFileSync(join(DIR, 'game.js'), 'utf8');
const L10N = readFileSync(join(DIR, 'l10n.js'), 'utf8');
const ON = SRC.replace("var SP_V2_ON=LANG!=='es';", 'var SP_V2_ON=true;');
const LEGACY = ['p-b', 'a-u', 'e-a', 'th', 'th-d', 'ee-i', 'v-w'];

let played;
function load(src, lang) {
  document.body.innerHTML = '<div id="menu"><button id="startBtn"></button></div><div id="app"></div>';
  played = [];
  window.Audio = class { constructor(s) { this.src = s; played.push(s); } play() { return Promise.resolve(); } pause() {} };
  delete window.CDE_STRINGS; delete window.CDE_STRINGS_SP_V2; delete window.SP_LEVELS;
  window.CDE_LANG = lang;
  new Function(L10N)();
  window.CDE_T = (k) => { const D = window.CDE_STRINGS; return (D[lang] || {})[k] ?? D.en[k]; };
  window.CDE_LVL = (n, m) => `${n}/${m}`; window.CDE_SCORE = () => {}; // ../cde-l10n.js: src/__tests__/levelCard.test.js
  new Function(src)();
  return window.SP_LEVELS;
}
const $ = (s) => document.querySelector(s);
const word = (src) => src.split('/').pop().replace(/\.mp3.*$/, '');
// answer all 8 rounds of the current level correctly (the target is the clip each round auto-plays)
function playLevel() {
  for (let r = 0; r < 8; r++) {
    vi.advanceTimersByTime(260);
    $(`#app .opt[data-word="${word(played[played.length - 1])}"]`).click();
    vi.advanceTimersByTime(950);
  }
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Sound Pairs v2: on for en and he, es as before until its copy freeze ends', () => {
  it.each(['he', 'en'])('%s: the shipped game opens with the teach step', (lang) => {
    load(SRC, lang);
    $('#startBtn').click();
    expect($('#app .teach')).not.toBeNull();
  });
  it.each(['es'])('%s: same 7 levels in the same order, all /audio/pairs/, no teach step, no draft strings', (lang) => {
    const lv = load(SRC, lang);
    expect(lv.map((l) => l.id)).toEqual(LEGACY);
    expect(lv.map((l) => l.pairs.length)).toEqual([4, 6, 5, 3, 3, 6, 3]);   // 12-26: thin/tin, though/dough, breathe/breed out, no voice says them clearly enough;
    // 01-02: pack/back, mouth/mouse, thank/tank, feet/fit, heel/hill, cheek/chick out (body words, a weapon), cheap/chip in
    expect(lv.every((l) => !l.quiet)).toBe(true);
    for (const l of ['he', 'es', 'en']) expect(window.CDE_STRINGS[l].teachTitle).toBeUndefined();
    $('#startBtn').click();
    expect($('#app .teach')).toBeNull();
    expect(document.querySelectorAll('#app .opt')).toHaveLength(2);
    vi.advanceTimersByTime(260);
    expect(played.length).toBeGreaterThan(0);
    expect(played.every((s) => s.startsWith('/audio/pairs/'))).toBe(true);
  });
});

describe('Sound Pairs v2 with the flag on', () => {
  it('he order starts with p-b, ends with the measured-hardest contrast (ee-i) and keeps every legacy level', () => {
    const ids = load(ON, 'he').map((l) => l.id);
    expect(ids.at(-1)).toBe('ee-i');
    expect([...ids].sort()).toEqual([...LEGACY].sort());
    expect(ids[0]).toBe('p-b');
  });

  it('the teach step shows once per contrast: before its first round, not on a retry, again for the next contrast', () => {
    const lv = load(ON, 'he');
    $('#startBtn').click();
    const cards = [...document.querySelectorAll('#app .teach .opt')];
    expect(cards.map((c) => c.dataset.word)).toEqual(['pear', 'bear']);
    expect(cards.map((c) => c.querySelector('.teach-snd').textContent)).toEqual(['p', 'b']);
    expect($('#app .teach-h').textContent).toContain('שני צלילים');
    expect(cards[0].querySelector('.opt-gl').textContent).toBe('אגס');
    vi.advanceTimersByTime(450);
    expect(played).toEqual([expect.stringMatching(/^\/audio\/pairs\/pear\.mp3\?v=\d+$/)]); // the demo plays sound 1, then sound 2 when it ends
    $('#teachGo').click();
    expect($('#app .teach')).toBeNull();
    playLevel();
    expect($('#app .card')).not.toBeNull();
    [...document.querySelectorAll('#app .card button')].find((b) => b.classList.contains('ghost')).click(); // retry
    expect($('#app .teach')).toBeNull();
    expect(document.querySelectorAll('#app .opts .opt')).toHaveLength(2);
    playLevel();
    $('#app .card .primary').click(); // next level
    expect($('#app .teach')).not.toBeNull();
    expect($('#app .hud-label').textContent).toBe(lv[1].label.he);
  });

  it('es gets a Spanish-speaker set (sh/ch, short e/i) built only from clips that exist', () => {
    const lv = load(ON, 'es');
    const ids = lv.map((l) => l.id);
    expect(ids).toEqual(expect.arrayContaining([...LEGACY, 'sh-ch', 'e-i']));
    expect(ids.slice(-1)).toEqual(['ee-i']);
    const es = lv.filter((l) => l.quiet);
    expect(es.map((l) => l.id).sort()).toEqual(['e-i', 'sh-ch']);
    for (const l of es) {
      expect(l.pairs.length).toBeGreaterThanOrEqual(4);
      for (const w of l.pairs.flat()) expect(existsSync(join(process.cwd(), 'public', 'audio', 'pairs', `${w}.mp3`)), w).toBe(true);
    }
    // every teach clip exists in its level's audio set, and every word has an es gloss
    const teach = SRC.match(/teach:\{([^}]*)\}/)[1];
    for (const l of lv) {
      const ws = teach.match(new RegExp(`'${l.id}':'([^']+)'`))[1].split(' ').map((s) => s.split('/')[1]);
      for (const w of ws) expect(existsSync(join(process.cwd(), 'public', 'audio', 'pairs', `${w}.mp3`)), w).toBe(true);
    }
  });

  it('an es level plays the clips of this game (one speaker per pair: soundPairsVoice.test.js) and sends no new beacon item', () => {
    const lv = load(ON, 'es');
    const sent = [];
    navigator.sendBeacon = vi.fn((u, b) => { sent.push(JSON.parse(b)); return true; });
    $('#startBtn').click();
    $('#teachGo').click();
    playLevel(); // p-b
    $('#app .card .primary').click();
    expect(lv[1].id).toBe('sh-ch');
    vi.advanceTimersByTime(450);
    expect(played[played.length - 1]).toMatch(/^\/audio\/pairs\/ship\.mp3/);
    $('#teachGo').click();
    vi.advanceTimersByTime(260);
    expect(played[played.length - 1]).toMatch(/^\/audio\/pairs\//);
    $(`#app .opt[data-word="${word(played[played.length - 1])}"]`).click();
    const items = sent.flatMap((b) => b.batch).filter((x) => x.e === 'mp').map((x) => x.i);
    expect(items.every((i) => i.startsWith('p-b_'))).toBe(true);
    delete navigator.sendBeacon;
  });
});

// Owner 12-26: "I am getting repeating words one after the other in the same stage". The pairs were shuffled, played, and
// shuffled again without a look at what had just been played.
describe('Sound Pairs: no pair comes straight back', () => {
  it.each(['en', 'he', 'es'])('%s: in every level two other pairs come between, every pair is asked, and no word three times running', (lang) => {
    const levels = load(SRC, lang), bad = new Set();
    $('#startBtn').click();
    levels.forEach((lv, li) => {
      for (let run = 0; run < 25; run++) {
        $('#teachGo')?.click();
        const rounds = [];
        for (let r = 0; r < 8; r++) {
          vi.advanceTimersByTime(260);
          const w = word(played[played.length - 1]);
          rounds.push({ w, pair: lv.pairs.findIndex((p) => p.includes(w)) });
          $(`#app .opt[data-word="${w}"]`).click();
          vi.advanceTimersByTime(950);
        }
        rounds.forEach((x, i) => { if (rounds.slice(Math.max(0, i - 2), i).some((y) => y.pair === x.pair)) bad.add(`${lv.id}: ${rounds.map((y) => y.w).join(' ')}`); });
        if (new Set(rounds.map((x) => x.pair)).size !== Math.min(8, lv.pairs.length)) bad.add(`${lv.id}: a pair was never asked`);
        lv.pairs.forEach((p, k) => { const a = rounds.filter((x) => x.pair === k).map((x) => x.w); if (a.length > 2 && new Set(a).size < 2) bad.add(`${lv.id}: ${a.join(' ')}`); });
        const last = li === levels.length - 1;
        if (run < 24) { if (last) break; [...document.querySelectorAll('#app .card button')].find((b) => b.classList.contains('ghost')).click(); }
      }
      if (li < levels.length - 1) $('#app .card .primary').click();
    });
    expect([...bad]).toEqual([]);
  });
});
