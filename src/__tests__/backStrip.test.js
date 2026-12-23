// Return research 12-13 (A1470): the "My menu" strip for static pages ships dark. With the flag off nothing is added;
// with it on, only a device that has a player sees it, and it shows no child's data.
import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { join } from 'node:path';

const SRC = readFileSync(join(process.cwd(), 'public/back-strip.js'), 'utf8');
const run = (on) => new Function(on ? SRC.replace('var BACKSTRIP_ON=false;', 'var BACKSTRIP_ON=true;') : SRC)();
const setPlayer = (has) => localStorage.setItem('childrendoenglish-players', JSON.stringify({ players: has ? [{ name: 'Dana', score: 99 }] : [] }));

describe('back-strip.js', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '<nav class="site-head">head</nav><main>page</main>';
    document.documentElement.setAttribute('lang', 'en');
    window.history.pushState({}, '', '/vocabulary/animals/');
  });
  it('ships dark: the flag is false in the source and the page is untouched', () => {
    expect(SRC).toContain('var BACKSTRIP_ON=false;');
    setPlayer(true);
    run(false);
    expect(document.getElementById('cde-back-strip')).toBeNull();
  });
  it('on: a device with a player gets one link to /app straight after the site header, with no child data', () => {
    setPlayer(true);
    run(true);
    const a = document.getElementById('cde-back-strip');
    expect(a.getAttribute('href')).toBe('/app');
    expect(a.textContent).toBe('My menu');
    expect(a.previousElementSibling.className).toBe('site-head');
    expect(document.body.textContent).not.toContain('Dana');
    run(true);
    expect(document.querySelectorAll('#cde-back-strip').length).toBe(1);
  });
  it('on: a device with no player sees nothing', () => {
    setPlayer(false);
    run(true);
    expect(document.getElementById('cde-back-strip')).toBeNull();
  });
  it('on: game pages and the app keep their own menu, and he/es use their own strings', () => {
    setPlayer(true);
    window.history.pushState({}, '', '/games/word-zapper/');
    run(true);
    expect(document.getElementById('cde-back-strip')).toBeNull();
    window.history.pushState({}, '', '/he/vocabulary/animals/');
    document.documentElement.setAttribute('lang', 'he');
    run(true);
    expect(document.getElementById('cde-back-strip').textContent).toBe('לתפריט שלי');
  });
  it('is loaded by every generated page', () => {
    const gen = readFileSync(join(process.cwd(), 'scripts/generate-seo-pages.js'), 'utf8');
    expect(gen).toContain('<script defer src="/back-strip.js"></script>');
  });
});
