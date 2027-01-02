// Two faults of the Hebrew look of the grammar games, each seen on a 360 px phone:
// (a) Pronoun Swap start screen: the Hebrew line of what to do carries the example "Tom is tall → He is tall" itself, so the
//     example pill below it showed the same sentence a second time. In Hebrew the pill is not shown; English and Spanish keep it.
// (b) Yesterday I end title "אלופי ה-Past Simple!": the line broke after "ה-", so "Past Simple!" stood alone on line two. A Hebrew
//     prefix with its hyphen, the English box after it and the mark that closes it are one piece that does not break (.nb).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openGame, closeGame, read, tick } from './helpers/gamePage.js';
import { seeded } from '../../scripts/grammar-sentences.mjs';

vi.setConfig({ testTimeout: 60000 });
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] }); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { if (css) css.remove(); css = null; closeGame(); vi.useRealTimers(); });

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], GR = () => window.GR;
let css = null;
function openIn(game, lang) {
  document.documentElement.removeAttribute('data-cde-lang');
  const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');   // as in a browser: the scripts first, then the page is translated
  openGame(game, lang === 'en' ? '' : `?lang=${lang}`); state.mockRestore(); document.dispatchEvent(new Event('DOMContentLoaded')); GR().setRandom(seeded(4));
  css = document.head.appendChild(document.createElement('style')); css.textContent = read('grammar.css');
}
const shows = (n) => getComputedStyle(n).display !== 'none';
async function right() { const k = GR().roundKey; GR().dbg.solveForTest(); for (let i = 0; i < 40 && GR().roundKey === k; i++) await tick(200); }
async function lastLevelWon(game, lang) { openIn(game, lang); $('#startBtn').click(); GR().dbg.startLevel(2); for (let i = 0; i < GR().GOAL; i++) await right(); return $('#app .card h2'); }
const EXAMPLE = 'Tom is tall. → He is tall.';

describe('Pronoun Swap start screen: the example shows once', () => {
  it('Hebrew: the line of what to do carries the example, so the example pill is not shown', () => {
    openIn('pronoun-swap', 'he');
    expect($('#menu .sub').textContent).toContain('Tom is tall → He is tall');
    const pills = $$('#menu .pills .pill');
    expect(pills.map((p) => p.textContent)).toEqual([EXAMPLE, 'he · she · it · we · they']);
    expect(shows(pills[0])).toBe(false);
    expect(shows(pills[1])).toBe(true);
    const shown = $$('#menu .sub, #menu .pills .pill').filter(shows).map((n) => n.textContent).join(' ');
    expect(shown.match(/Tom is tall/g)).toHaveLength(1);
  });
  it.each(['en', 'es'])('%s: both pills show as before, words unchanged', (lang) => {
    openIn('pronoun-swap', lang);
    const pills = $$('#menu .pills .pill');
    expect(pills.map((p) => p.textContent)).toEqual([EXAMPLE, 'he · she · it · we · they']);
    for (const p of pills) { expect(shows(p)).toBe(true); expect(p.getAttribute('dir')).toBe('ltr'); expect(p.getAttribute('lang')).toBe('en'); }
  });
  it.each(['where-is-it', 'yesterday-i'])('%s in Hebrew: its pills are not examples the line repeats, all show', (game) => {
    openIn(game, 'he');
    expect($$('#menu .pills .pill').length).toBeGreaterThan(0);
    for (const p of $$('#menu .pills .pill')) expect(shows(p)).toBe(true);
  });
});

describe('Yesterday I end title in Hebrew: "ה-Past Simple!" stays together', () => {
  it('the prefix, its hyphen, the English box and the mark are one piece that cannot break; the words are unchanged', async () => {
    const h2 = await lastLevelWon('yesterday-i', 'he');
    expect(h2.textContent.trim()).toBe('אלופי ה-Past Simple!');
    const nb = h2.querySelectorAll('.nb');
    expect(nb).toHaveLength(1);
    expect(nb[0].innerHTML).toBe('ה-<bdi dir="ltr">Past Simple</bdi>!');
    // a break stays possible before the piece (320 px): the space after the first word is outside it
    expect(nb[0].previousSibling.nodeType).toBe(3); expect(nb[0].previousSibling.textContent).toBe(' אלופי ');
    expect(getComputedStyle(nb[0]).whiteSpace).toBe('nowrap');
  });
  it('the string itself is as decided: the piece is made where the title is drawn', async () => {
    await lastLevelWon('yesterday-i', 'he');
    expect(window.CDE_STRINGS.he.allDone.replace(/<svg[\s\S]*?<\/svg>/g, '').trim()).toBe('אלופי ה-<bdi dir="ltr">Past Simple</bdi>!');
  });
  it.each([['yesterday-i', 'en'], ['yesterday-i', 'es'], ['pronoun-swap', 'he'], ['where-is-it', 'he']])('%s in %s: a title without such a piece is drawn as it was', async (game, lang) => {
    const h2 = await lastLevelWon(game, lang);
    expect(h2.querySelector('.nb')).toBeNull();
    expect(h2.innerHTML).toBe(new DOMParser().parseFromString(window.CDE_STRINGS[lang].allDone, 'text/html').body.innerHTML);
  });
});
