// arr: one daily total of where a game's visitors come from (<source>@<page>). The page side (public/land-beacon.js), what
// the server takes (api/land.js), the report (tools/reads/arrivals.mjs) and what the privacy page says about it.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { GAME_HUB } from '../data/gameHub.js';
import { CATEGORIES } from '../data/words.js';
import { topicPath } from '../data/topicPages.js';
import { arrivals, report } from '../../tools/reads/arrivals.mjs';

const calls = [];
vi.mock('@neondatabase/serverless', () => ({
  neon: () => async (strings, ...values) => { calls.push({ sql: strings.join('?'), values }); return /AS rows/.test(strings.join('?')) ? [{ rows: 0 }] : []; },
}));
const { default: handler, ARR_PAGES } = await import('../../api/land.js');
const read = (f) => readFileSync(join(import.meta.dirname, '..', '..', f), 'utf8');
const SRC = read('public/land-beacon.js');
const CHATGPT = '?utm_source=chatgpt.com';

// A made-up event is never trusted, so the page's listeners are called directly.
function open(url, referrer = '') {
  localStorage.setItem('cde_seen', '2000-01-01');
  window.history.replaceState(null, '', url);
  Object.defineProperty(document, 'referrer', { configurable: true, get: () => referrer });
  document.body.innerHTML = '<a href="/"><b id="in-link">x</b></a><button id="b">x</button>';
  const sent = [], on = [];
  Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: (u, b) => { sent.push(JSON.parse(b)); return true; } });
  const add = vi.spyOn(document, 'addEventListener').mockImplementation((t, f) => on.push([t, f]));
  const del = vi.spyOn(document, 'removeEventListener').mockImplementation((t, f) => { const i = on.findIndex((x) => x[0] === t && x[1] === f); if (i >= 0) on.splice(i, 1); });
  const win = vi.spyOn(window, 'addEventListener').mockImplementation(() => {});
  delete window.__cdeLand;
  new Function(SRC)();
  const fire = (type, sel = '#b', extra = {}) => { for (const [t, f] of [...on]) if (t === type) f({ type, isTrusted: true, target: document.querySelector(sel), ...extra }); };
  return { fire, arr: () => sent.flatMap((x) => x.batch || []).filter((x) => x.e === 'arr').map((x) => x.i), raw: () => sent.find((x) => x.batch?.some((y) => y.e === 'arr')), end: () => { add.mockRestore(); del.mockRestore(); win.mockRestore(); } };
}
const tapped = (url, ref) => { const p = open(url, ref); p.fire('pointerdown'); p.end(); return p.arr(); };

beforeEach(() => localStorage.clear());
afterEach(() => { delete document.referrer; vi.restoreAllMocks(); });

describe('what a page counts', () => {
  it('source and game, once per page load, at the first tap or key', () => {
    const p = open(`/games/read-it/${CHATGPT}`);
    expect(p.arr()).toEqual([]);                        // opening alone counts nothing
    p.fire('pointerdown', '#b', { isTrusted: false });
    p.fire('keydown', '#b', { key: 'Tab' });
    p.fire('keydown', '#b', { key: 'r', metaKey: true });
    expect(p.arr()).toEqual([]);
    p.fire('keydown', '#b', { key: 'Enter' });
    p.fire('pointerdown'); p.fire('keydown', '#b', { key: 'a' });
    expect(p.arr()).toEqual(['ai@g-read-it']);
    p.end();
  });
  it('a tap on a link counts as well: handed to the browser at once, and the link is not held back', () => {
    for (const [type, extra] of [['pointerdown', {}], ['keydown', { key: 'Enter' }]]) {
      const p = open('/games/animals/'), hold = vi.fn(), net = vi.spyOn(globalThis, 'fetch').mockImplementation(() => { throw new Error('not with fetch: it dies with the page'); });
      p.fire(type, '#in-link', { ...extra, preventDefault: hold, stopPropagation: hold, stopImmediatePropagation: hold });
      expect(p.arr()).toEqual(['direct@t-animals']);      // sent before the listener returns: no timer, nothing to wait for
      expect(hold).not.toHaveBeenCalled(); expect(net).not.toHaveBeenCalled();
      p.end();
    }
  });
  it('nobody is counted before their privacy page says so: the Spanish interface exactly when the Spanish page has the sentence', () => {
    const says = read('src/utils/i18n-es.js').includes('cuántas visitas llegaron desde un asistente de IA'), es = (...i) => (says ? i : []);
    expect(tapped('/games/read-it/?lang=es')).toEqual(es('direct@g-read-it'));
    localStorage.setItem('cde_lang', 'es');
    expect(tapped('/games/read-it/')).toEqual(es('direct@g-read-it')); expect(tapped('/games/')).toEqual(es('direct@list'));
    localStorage.setItem('cde_lang', 'he');
    expect(tapped('/games/read-it/')).toEqual(['direct@g-read-it']);
    localStorage.clear();
    for (const u of ['/es/', '/es/primaria/']) expect(tapped(u), u).toEqual([]);
  });
  it('the four sources; a page opened from a page of ours is no arrival', () => {
    expect(tapped('/games/read-it/', 'https://chatgpt.com/')).toEqual(['ai@g-read-it']);
    expect(tapped('/games/read-it/', 'https://www.google.com/')).toEqual(['seo@g-read-it']);
    expect(tapped('/games/read-it/')).toEqual(['direct@g-read-it']);
    expect(tapped(`/games/read-it/${CHATGPT}`, 'https://classroom.google.com/')).toEqual(['external@g-read-it']);
    expect(tapped('/games/read-it/', `${location.origin}/games/`)).toEqual([]);
  });
  it('topic pages and the lists are items of their own; other pages count none', () => {
    expect(tapped('/games/animals/')).toEqual(['direct@t-animals']);
    expect(tapped('/games/feelings-words/')).toEqual(['direct@t-feelings-words']);
    expect(tapped('/games/feelings/')).toEqual(['direct@g-feelings']);
    expect(tapped('/he/english-games/feelings/')).toEqual(['direct@he-feelings']);
    expect(tapped('/games/')).toEqual(['direct@list']);
    expect(tapped('/he/english-games/')).toEqual(['direct@list-he']);
    for (const u of ['/', '/he/', '/he/english-games/ages-6-8/', '/vocabulary/animals/', '/units/jet-1/unit-1/']) expect(tapped(u), u).toEqual([]);
  });
  it('sends the item and the interface language only, keeps nothing on the device, and skips our own browsers', () => {
    const p = open('/games/word-memory/?topic=animals');
    const before = JSON.stringify([{ ...localStorage }, { ...sessionStorage }]);
    p.fire('pointerdown'); p.end();
    expect(JSON.stringify([{ ...localStorage }, { ...sessionStorage }])).toBe(before);
    expect(p.raw()).toEqual({ batch: [{ e: 'arr', i: 'direct@g-word-memory' }], l: 'en' });
    localStorage.setItem('cde_internal', '1');
    expect(tapped('/games/word-memory/')).toEqual([]);
  });
});

describe('what the server takes', () => {
  const HEAD = { host: 'childrendoenglish.com', origin: 'https://childrendoenglish.com', 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' };
  const stored = async (items, headers = HEAD) => {
    process.env.CDE_DATABASE_URL = 'postgres://x';
    calls.length = 0;
    const res = { status: () => res, end: () => res, json: () => res };
    await handler({ method: 'POST', headers, body: { batch: items.map((i) => ({ e: 'arr', i })) } }, res);
    return calls.filter((c) => /INSERT INTO cde_learn/.test(c.sql) && c.values[0] === 'arr').map((c) => c.values[1]);
  };
  it('every page that has games, from every source: exactly what the pages send', async () => {
    const urls = [...Object.keys(GAME_HUB).map((g) => `/games/${g}/`), ...CATEGORIES.map((c) => topicPath(c)), ...CATEGORIES.map((c) => topicPath(c, 'he')), '/games/', '/he/english-games/'];
    const sent = urls.flatMap((u) => tapped(u));
    expect(new Set(sent.map((i) => i.split('@')[1]))).toEqual(new Set(ARR_PAGES));
    expect(sent.every((i) => i.length <= 40)).toBe(true);
    expect((await stored(sent.slice(0, 30))).length + (await stored(sent.slice(30))).length).toBe(ARR_PAGES.length);
    const each = ['ai', 'seo', 'direct', 'external'].map((s) => `${s}@g-category-conveyor`);
    expect(await stored(each)).toEqual(each);
  });
  it('nothing else', async () => {
    expect(await stored(['ai@g-my-game', 'internal@g-read-it', 'ai@t-ages-6-8', 'ai@he-feelings-words', 'chatgpt@list', 'ai@', 'g-read-it', 'ai@g-read-it~1', 'ai@g-read-it@x', 'ai@app'])).toEqual([]);
    expect(await stored(['ai@g-read-it'], { ...HEAD, 'user-agent': 'Googlebot/2.1' })).toEqual([]);
  });
});

describe('the report', () => {
  const rows = [
    { day: '2027-01-11', ev: 'arr', item: 'ai@g-read-it', lang: 'en', n: 3 }, { day: '2027-01-12', ev: 'arr', item: 'ai@g-read-it', lang: 'es', n: 2 },
    { day: '2027-01-12', ev: 'arr', item: 'seo@g-read-it', lang: 'en', n: '4' }, { day: '2027-01-12', ev: 'arr', item: 'direct@list', lang: 'en', n: 1 },
    { day: '2027-01-13', ev: 'arr', item: 'ai@g-read-it', lang: 'en', n: 50 }, { day: '2027-01-12', ev: 't1', item: 'g-read-it', lang: 'en', n: 9 },
  ];
  it('adds up per page and source, first and last day included, other tallies left out', () => {
    expect(arrivals(rows, { from: '2027-01-11', to: '2027-01-12' })).toEqual([
      { page: 'g-read-it', ai: 5, seo: 4, direct: 0, external: 0, total: 9 }, { page: 'list', ai: 0, seo: 0, direct: 1, external: 0, total: 1 },
    ]);
    expect(report(rows, { from: '2027-01-11', to: '2027-01-12' }).split('\n').at(-1).trim().split(/\s+/)).toEqual(['all', '5', '4', '1', '0', '10']);
    expect(report([])).toMatch(/No arrivals/);
  });
});

describe('the privacy page names this total', () => {
  it('en, he and es', () => {
    expect(read('src/utils/i18n.js')).toContain('For each game, each topic page and the lists of games we keep one more daily total: how many visits came from an AI assistant, from a search engine, from another site or without a known source. A visit is counted at the first tap or key press on the page.');
    expect(read('src/utils/i18n-he.js')).toContain('לכל משחק, לכל דף נושא ולרשימות המשחקים אנחנו שומרים עוד סיכום יומי אחד: כמה ביקורים הגיעו ממעוזר AI, ממנוע חיפוש, מאתר אחר או בלי מקור ידוע. ביקור נספר בנגיעה הראשונה בדף או בלחיצה הראשונה על מקש.');
    expect(read('src/utils/i18n-es.js')).toContain('De cada juego, de cada página de tema y de las listas de juegos guardamos un total diario más: cuántas visitas llegaron desde un asistente de IA, desde un buscador, desde otro sitio o sin origen conocido. Una visita se cuenta con el primer toque en la página o la primera tecla.');
  });
});
