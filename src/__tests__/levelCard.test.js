// The card after a level, and what a child sees after a miss (owner 12-26: "In stage it shows the number of the stage, at the end
// of the stage it is the number of correct answers: confusing" and "When wrong it is not clear what to do next").
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const DIR = join(process.cwd(), 'public', 'games');
const read = (...p) => readFileSync(join(DIR, ...p), 'utf8');
const GAMES = readdirSync(DIR).filter((g) => existsSync(join(DIR, g, 'game.js')));
const heard = [];
const listen = document.addEventListener.bind(document);
document.addEventListener = (t, f, o) => { heard.push([t, f, o]); listen(t, f, o); }; // each run of the shared file adds its listeners: only the last set may live
function shared(lang) {
  heard.splice(0).forEach(([t, f, o]) => document.removeEventListener(t, f, o));
  localStorage.setItem('cde_lang', lang);
  delete window.CDE_STRINGS;
  new Function(read('cde-l10n.js'))();
}
beforeEach(() => { document.body.innerHTML = '<div id="box"><p class="score">6 / 8</p></div>'; });
afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; localStorage.clear(); });

describe('the card after a level', () => {
  it.each([['en', 'Level 1 of 7 done!', 'Right on the first try:'], ['he', 'שלב 1 מתוך 7 הושלם!', 'נכון כבר בניסיון הראשון:']])('%s: names the level, and says what the figure counts', (lang, title, label) => {
    shared(lang);
    expect(window.CDE_LVL(1, 7)).toBe(title);
    window.CDE_SCORE(document.querySelector('.score'));
    expect(document.querySelector('.score').previousElementSibling.textContent).toBe(label);
  });
  it('es keeps its old text for now', () => {
    shared('es');
    window.CDE_STRINGS = { es: { levelDone: '¡Nivel completado!' } };
    expect(window.CDE_LVL(1, 7)).toBe('¡Nivel completado!');
    window.CDE_SCORE(document.querySelector('.score'));
    expect(document.querySelectorAll('#box p')).toHaveLength(1);
  });
  it('no game shows a bare "6 / 8" or a level title without its number', () => {
    const bad = [];
    for (const g of GAMES) {
      const s = read(g, 'game.js');
      if (g !== 'picture-bingo' && s.includes("T('levelDone')"))   // it counts cards ("Card done!") and shows no "6 / 8"
        bad.push(`${g}: level title without the number`);
      if (/'score',S\.score\+' \/ '/.test(s) && !s.includes('CDE_SCORE(')) bad.push(`${g}: bare score`);
    }
    expect(bad).toEqual([]);
  });
});

describe('Missing Letter after a miss', () => {
  it('rings the one letter left to tap; the others can no longer be tapped', () => {
    vi.useFakeTimers();
    const src = read('missing-letter', 'game.js');
    const body = src.slice(src.indexOf('// what to do next is on the buttons'), src.indexOf('blank.textContent=r.answer; blank.className=\'blank shown\''));
    document.body.innerHTML = ['a', 'b', 'c', 'd'].map((l) => `<button class="opt" data-letter="${l}"></button>`).join('');
    const opts = document.body, b = opts.children[0];
    new Function('opts', 'b', 'r', body)(opts, b, { answer: 'c' });
    expect([...opts.children].map((o) => [o.disabled, o.classList.contains('hint'), o.classList.contains('off')])).toEqual([[true, false, false], [true, false, true], [false, true, false], [true, false, true]]);
  });
});

// Owner 12-27: "Letter Drop: the vest image doesn't appear. Any other words missing images?"
describe('pictures', () => {
  it('every word a game can ask has its picture and its sound', () => {
    const bank = [...read('word-bank.js').matchAll(/^\["([^"]+)","([^"]+)"/gm)], bad = [];
    expect(bank.length).toBeGreaterThan(500);
    const has = (...p) => existsSync(join(process.cwd(), 'public', ...p));
    for (const [, id, en] of bank) {
      if (!has('images', `${id}.webp`)) bad.push(`${id}: no picture`);
      if (!has('audio', `${id}.mp3`) && !has('audio', `${en.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.mp3`)) bad.push(`${id}: no sound`);
    }
    expect(bad).toEqual([]);
  });
  it('a picture that fails is asked for three more times, then a drawing says so, and a tap loads it', () => {
    vi.useFakeTimers();
    shared('en');
    document.body.innerHTML = '<div id="app"><img src="/images/vest.webp" alt=""></div>';
    const im = document.querySelector('img'), fail = () => im.dispatchEvent(new Event('error'));
    for (let i = 0; i < 3; i++) { fail(); vi.advanceTimersByTime(5100); expect(im.getAttribute('src')).toMatch(/^\/images\/vest\.webp\?r=\d+$/); }
    fail();
    expect(im.getAttribute('src')).toBe('/games/no-picture.svg');
    expect(existsSync(join(DIR, 'no-picture.svg'))).toBe(true);
    im.click();
    expect(im.getAttribute('src')).toMatch(/^\/images\/vest\.webp\?r=\d+$/);
  });
});
