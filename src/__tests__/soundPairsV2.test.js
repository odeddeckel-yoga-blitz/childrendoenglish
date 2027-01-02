// Sound Pairs v2 (idea run 8, CDE #1; one game for every interface language since 01-02, see soundPairsTeach.test.js):
// a teach step before each contrast's first round, a Spanish-speaker level set built only from clips that exist,
// and one level order (the measured-hardest contrast, ee-i, goes last).
// The game script runs in jsdom with Audio mocked and fake timers.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const DIR = join(process.cwd(), 'public', 'games', 'sound-pairs');
const SRC = readFileSync(join(DIR, 'game.js'), 'utf8');
const L10N = readFileSync(join(DIR, 'l10n.js'), 'utf8');
const LEGACY = ['p-b', 'a-u', 'e-a', 'th', 'th-d', 'ee-i', 'v-w'];

let played;
function load(src, lang) {
  document.body.innerHTML = '<div id="menu"><button id="startBtn"></button></div><div id="app"></div>';
  played = [];
  window.Audio = class { constructor(s) { this.src = s; played.push(s); } play() { return Promise.resolve(); } pause() {} };
  delete window.CDE_STRINGS; delete window.SP_LEVELS;
  window.CDE_LANG = lang;
  new Function(L10N)();
  window.CDE_T = (k) => { const D = window.CDE_STRINGS; return (D[lang] || {})[k] ?? D.en[k]; };
  window.CDE_LVL = (n, m) => `${n}/${m}`; window.CDE_SCORE = () => {}; // ../cde-l10n.js: src/__tests__/levelCard.test.js
  new Function(src)();
  return window.SP_LEVELS;
}
const $ = (s) => document.querySelector(s);
const word = (src) => src.split('/').pop().replace(/\.mp3.*$/, '');
// answer every round of the level on the screen correctly (the target is the clip each round auto-plays); returns the targets.
// Since 01-02 a level is 10 rounds, a listening level 6 when the first six are right, and level 1 meets each pair before it asks.
function playLevel() {
  const out = [];
  while (!$('#app .card')) {
    $('#teachGo')?.click();
    vi.advanceTimersByTime(260);
    out.push(word(played[played.length - 1]));
    $(`#app .opts:not(.teach) .opt[data-word="${out.at(-1)}"]`).click();
    vi.advanceTimersByTime(950);
  }
  return out;
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Sound Pairs: one game in every interface language (01-02; Spanish was held on the old game until 12-31)', () => {
  it.each(['he', 'en', 'es'])('%s: the game opens with a teach step, and its line is there', (lang) => {
    load(SRC, lang);
    $('#startBtn').click();
    expect($('#app .teach')).not.toBeNull();
    expect(window.CDE_STRINGS[lang].teachTitle).toBeTruthy();
    expect(window.CDE_STRINGS[lang].meetTitle).toBeTruthy();
  });
  it('the listening levels keep their pairs: 4, 6, 5, 3, 3, 6, 3', () => {
    const lv = load(SRC, 'en');
    // 12-26: thin/tin, though/dough, breathe/breed out, no voice says them clearly enough;
    // 01-02: pack/back, mouth/mouse, thank/tank, feet/fit, heel/hill, cheek/chick out (body words, a weapon), cheap/chip in
    expect(LEGACY.map((id) => lv.find((l) => l.id === id).pairs.length)).toEqual([4, 6, 5, 3, 3, 6, 3]);
    expect(lv.every((l) => !l.quiet)).toBe(true);
  });
});

describe('Sound Pairs: the levels and their teach step', () => {
  it('the picture level first, then p-b (its words were just met with photos), the measured-hardest contrast (ee-i) last, every contrast kept', () => {
    const ids = load(SRC, 'he').map((l) => l.id);
    expect(ids.at(-1)).toBe('ee-i');
    expect(ids.slice(1).sort()).toEqual([...LEGACY].sort());
    expect(ids.slice(0, 2)).toEqual(['pics', 'p-b']);
  });

  it('the teach step of a contrast shows before its first round, not on a free retry after a pass, again for the next contrast', () => {
    const lv = load(SRC, 'he');
    $('#startBtn').click();
    playLevel();                       // the picture level
    $('#app .card .primary').click();
    const cards = [...document.querySelectorAll('#app .teach .opt')];
    expect(cards.map((c) => c.dataset.word)).toEqual(['pear', 'bear']);
    expect(cards.map((c) => c.querySelector('.teach-snd').textContent)).toEqual(['p', 'b']);
    expect(cards.every((c) => c.querySelector('img'))).toBe(true);   // both words have a photo: the teach step shows it
    expect($('#app .teach-h').textContent).toContain('שני צלילים');
    expect(cards[0].querySelector('.opt-gl').textContent).toBe('אגס');
    const n = played.length;
    vi.advanceTimersByTime(450);
    expect(played.slice(n)).toEqual([expect.stringMatching(/^\/audio\/pairs\/pear\.mp3\?v=\d+$/)]); // the demo plays sound 1, then sound 2 when it ends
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
    expect($('#app .hud-label').textContent).toBe(lv[2].label.he);
    expect(document.querySelectorAll('#app .teach img')).toHaveLength(0);   // vest / west: no photo for west, so none
  });

  it('es gets a Spanish-speaker set (sh/ch, short e/i) built only from clips that exist', () => {
    const lv = load(SRC, 'es');
    const ids = lv.map((l) => l.id);
    expect(ids).toEqual(expect.arrayContaining([...LEGACY, 'sh-ch', 'e-i']));
    expect(ids.slice(-1)).toEqual(['ee-i']);
    const es = lv.filter((l) => l.quiet);
    expect(es.map((l) => l.id).sort()).toEqual(['e-i', 'sh-ch']);
    for (const l of es) {
      expect(l.pairs.length).toBeGreaterThanOrEqual(4);
      for (const w of l.pairs.flat()) expect(existsSync(join(process.cwd(), 'public', 'audio', 'pairs', `${w}.mp3`)), w).toBe(true);
    }
    // every teach clip exists, is a pair of its own level, and every word has an es gloss
    const teach = SRC.match(/teach:\{([^}]*)\}/)[1];
    for (const l of lv.filter((x) => !x.pics)) {
      const ws = teach.match(new RegExp(`'${l.id}':'([^']+)'`))[1].split(' ').map((s) => s.split('/')[1]);
      for (const w of ws) expect(existsSync(join(process.cwd(), 'public', 'audio', 'pairs', `${w}.mp3`)), w).toBe(true);
      expect(l.pairs.map((p) => p.join()), l.id).toContain(ws.join());
    }
  });

  it('an es level plays the clips of this game (one speaker per pair: soundPairsVoice.test.js) and sends no new beacon item', () => {
    const lv = load(SRC, 'es');
    const sent = [];
    Object.defineProperty(navigator, 'webdriver', { value: false, configurable: true });
    navigator.sendBeacon = vi.fn((u, b) => { sent.push(JSON.parse(b)); return true; });
    $('#startBtn').click();
    playLevel(); $('#app .card .primary').click();   // pictures
    playLevel(); $('#app .card .primary').click();   // p-b
    expect(lv[2].id).toBe('sh-ch');
    vi.advanceTimersByTime(450);
    expect(played[played.length - 1]).toMatch(/^\/audio\/pairs\/ship\.mp3/);
    const n = sent.length;
    playLevel();
    expect(played.every((s) => s.startsWith('/audio/pairs/'))).toBe(true);
    const items = sent.flatMap((b) => b.batch).filter((x) => x.e === 'mp').map((x) => x.i);
    expect(items.length).toBeGreaterThan(10);
    expect(items.every((i) => /^(p-b|th|a-u|ee-i)_ok$/.test(i))).toBe(true);
    expect(sent.slice(n).flatMap((b) => b.batch).filter((x) => x.e === 'mp')).toEqual([]);   // the sh-ch level is not counted yet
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
        const rounds = playLevel().map((w) => ({ w, pair: lv.pairs.findIndex((p) => p.includes(w)) }));
        expect(rounds.length).toBe(lv.pics ? 10 : 6);
        rounds.forEach((x, i) => { if (rounds.slice(Math.max(0, i - 2), i).some((y) => y.pair === x.pair)) bad.add(`${lv.id}: ${rounds.map((y) => y.w).join(' ')}`); });
        if (new Set(rounds.map((x) => x.pair)).size !== Math.min(rounds.length, lv.pairs.length)) bad.add(`${lv.id}: a pair was never asked`);
        lv.pairs.forEach((p, k) => { const a = rounds.filter((x) => x.pair === k).map((x) => x.w); if (a.length > 2 && new Set(a).size < 2) bad.add(`${lv.id}: ${a.join(' ')}`); });
        const last = li === levels.length - 1;
        if (run < 24) { if (last) break; [...document.querySelectorAll('#app .card button')].find((b) => b.classList.contains('ghost')).click(); }
      }
      if (li < levels.length - 1) $('#app .card .primary').click();
    });
    expect([...bad]).toEqual([]);
  }, 120000);
});
