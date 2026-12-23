// Return research 12-13 (A1470), on from January (A2631): the "My menu" strip for static pages. With the flag off nothing is added;
// with it on, only a device that has a player sees it, and it shows no child's data.
import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { join } from 'node:path';

const SRC = readFileSync(join(process.cwd(), 'public/back-strip.js'), 'utf8');
const run = (on) => new Function(on ? SRC : SRC.replace('var BACKSTRIP_ON=true;', 'var BACKSTRIP_ON=false;'))();
const setPlayer = (has) => localStorage.setItem('childrendoenglish-players', JSON.stringify({ players: has ? [{ name: 'Dana', score: 99 }] : [] }));

describe('back-strip.js', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '<nav class="site-head">head</nav><main>page</main>';
    document.documentElement.setAttribute('lang', 'en');
    window.history.pushState({}, '', '/vocabulary/animals/');
  });
  it('is on in the source; with the switch off the page is untouched', () => {
    expect(SRC).toContain('var BACKSTRIP_ON=true;');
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
  it('not on pages whose play taps are being read: units and grades 3-6; grades 1-2 and topics have it', () => {
    setPlayer(true);
    const has = (p) => { document.getElementById('cde-back-strip')?.remove(); window.history.pushState({}, '', p); run(true); return !!document.getElementById('cde-back-strip'); };
    for (const p of ['/units/', '/units/jet-1/unit-1/', '/he/grade-3/', '/he/grade-6/']) expect(has(p), p).toBe(false);
    for (const p of ['/he/grade-1/', '/he/', '/vocabulary/animals/cat/', '/he/english-words/purim/']) expect(has(p), p).toBe(true);
  });
  it('a tap is counted once as cta menu-strip, never as the play click of the page', () => {
    setPlayer(true);
    run(true);
    const sent = [];
    Object.defineProperty(navigator, 'sendBeacon', { value: (u, b) => { sent.push(...(JSON.parse(b).batch || [])); return true; }, configurable: true });
    new Function(readFileSync('public/land-beacon.js', 'utf8'))();
    const a = document.getElementById('cde-back-strip');
    a.addEventListener('click', (e) => e.preventDefault());
    a.click(); a.click();
    expect(sent.filter((x) => x.e === 'cta')).toEqual([{ e: 'cta', i: 'menu-strip' }]);
    delete navigator.sendBeacon;
  });
  it('is loaded by every generated page', () => {
    const gen = readFileSync(join(process.cwd(), 'scripts/generate-seo-pages.js'), 'utf8');
    expect(gen).toContain('<script defer src="/back-strip.js"></script>');
  });
});
