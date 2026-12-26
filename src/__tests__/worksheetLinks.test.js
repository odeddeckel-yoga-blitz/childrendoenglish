// A finished worksheet nobody can find is not finished: Feelings, Opposites and Simon Says each link to their sheet, below the
// first screen and never beside Start, in every language; the sheet links back to its game and has the answers it promises.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { JSDOM } from 'jsdom';
import { buildWorksheets, WORKSHEETS_HOLD } from '../../scripts/build-worksheets.mjs';

const read = (f) => readFileSync(f, 'utf8');
const sheets = {};
buildWorksheets({ SITE: 'https://x.test', distDir: `${process.env.TMPDIR || '/tmp'}/cde-sheets-test`, publicDir: `${process.cwd()}/public`, escapeHtml: (s) => s,
  writePage: (file, html) => { sheets[file.split('/').at(-2)] = html; } });

describe.each([['feelings', 'feelings'], ['opposites', 'opposites'], ['simon-says', 'action-verbs']])('%s and its worksheet', (game, sheet) => {
  const href = `/printable-worksheets/${sheet}/`;
  const load = (lang) => {
    const w = new JSDOM(read(`public/games/${game}/index.html`).replace(/<script[^>]*src=[^>]*><\/script>/g, ''), { runScripts: 'outside-only', url: `https://x.test/?lang=${lang}` }).window;
    for (const f of ['cde-l10n.js', `${game}/l10n.js`]) w.eval(read(`public/games/${f}`));
    w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
    return w.document;
  };
  it('the game links to it, after Start and the first screen, before the text for parents', () => {
    const d = load('en'), links = [...d.querySelectorAll('a[href^="/printable-worksheets/"]')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual([href]);
    expect(links[0].textContent).toBe('Worksheet to print, with answers');
    const box = links[0].closest('#menu > .about.sheet');           // the white card that starts under the first screen
    expect(box.nextElementSibling.matches('section.about')).toBe(true);
    expect(d.getElementById('startBtn').compareDocumentPosition(box) & 4).toBe(4);
    expect(read('public/games/sticker.css')).toMatch(/\[data-page\] \.about\{[^}]*margin-top:max\(48px,calc\(100dvh - 640px\)\)/);
  });
  it('in Hebrew the link stays when the English text goes, and says that the sheet is in English', () => {
    const d = load('he'), a = d.querySelector(`a[href="${href}"]`);
    expect(d.querySelector('section.about').hidden).toBe(true);
    expect(a.textContent).toBe('דף עבודה להדפסה, עם תשובות (באנגלית)');
    expect(a.closest('[hidden]')).toBeNull(); expect(a.parentElement.getAttribute('dir')).toBe('rtl');
  });
  it('in Spanish too', () => {
    const a = load('es').querySelector(`a[href="${href}"]`);
    expect(a.textContent).toBe('Ficha para imprimir, con respuestas (en inglés)'); expect(a.closest('[hidden]')).toBeNull();
  });
  it('the sheet is out, has its answers, and leads back to the game', () => {
    const d = new JSDOM(sheets[sheet]).window.document;
    expect(WORKSHEETS_HOLD).toBe(false);
    expect(d.documentElement.lang).toBe('en');
    expect(d.querySelector(`a.play-online[href="/games/${game}/"]`)).not.toBeNull();
    expect(d.querySelector('#key').textContent).toContain('Answer key');
  });
});
