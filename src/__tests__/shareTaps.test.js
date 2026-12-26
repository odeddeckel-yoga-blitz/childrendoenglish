/**
 * Share taps on the unit pages (Factory idea #4, 12-14): the share block (scripts/build-unit-pages.mjs) sent nothing.
 * Each button now carries data-share=<wa|gc|teams|copy>; public/land-beacon.js sends it as an item on the EXISTING
 * cta event (cta @ share-<channel>, once per channel per page view, no act, no page/link/visitor data), and
 * api/land.js pins cta to the page-key shape so share-* passes and anything with @ / ~ is still dropped.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mkdtempSync, readFileSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { WORDS, collides } from '../data/words';
import { BOOKS, UNITS } from '../data/units';
import { buildUnitPages } from '../../scripts/build-unit-pages.mjs';

const calls = [];
vi.mock('@neondatabase/serverless', () => ({
  neon: () => Object.assign(async (strings, ...values) => { calls.push({ sql: strings.join('?'), values }); return []; },
    { query: async (text, params) => { calls.push({ sql: text, values: params }); return []; } }),
}));

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const publicDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public');
const BEACON = readFileSync(resolve(publicDir, 'land-beacon.js'), 'utf8');
const CHANNELS = ['wa', 'gc', 'teams', 'copy'];

function unitHtml() {
  const distDir = mkdtempSync(join(tmpdir(), 'share-'));
  const live = { ...UNITS[0], book: 'jet-2', unit: 3, test: false, source: 'https://example.com/list.pdf' };
  buildUnitPages({
    SITE: 'https://childrendoenglish.com', distDir, publicDir, escapeHtml, WORDS, collides, BOOKS, UNITS: [live],
    writePage: (p, html) => writeFileSync(p, html, 'utf-8'),
  });
  return readFileSync(join(distDir, 'units', 'jet-2', 'unit-3', 'index.html'), 'utf-8');
}
const shareSection = (html) => html.match(/<section class="section share"[\s\S]*?<\/section>/)[0];

const LISTENERS = [];
afterEach(() => { for (const [t, type, fn, opt] of LISTENERS.splice(0)) t.removeEventListener(type, fn, opt); });
function loadBeacon(path, bodyHtml) {
  localStorage.clear();
  localStorage.setItem('cde_seen', new Date().toISOString().slice(0, 10)); // no return-visit tally in the way
  window.history.replaceState(null, '', path);
  document.body.innerHTML = bodyHtml;
  const sent = [];
  navigator.sendBeacon = vi.fn((url, body) => { sent.push(JSON.parse(body)); return true; });
  const wrap = (t) => { const orig = t.addEventListener; t.addEventListener = function (...a) { LISTENERS.push([t, ...a]); return orig.apply(this, a); }; return () => { t.addEventListener = orig; }; };
  const undo = [wrap(document), wrap(window)];
  delete window.__cdeLand;
  try { new Function(BEACON)(); } finally { undo.forEach((u) => u()); }
  sent.length = 0; // only what the taps send
  return sent;
}
const items = (sent) => sent.flatMap((b) => b.batch || []);

describe('unit-page share block carries the beacon channel', () => {
  it('the Google Classroom link is also at the top of a unit page, before the word table (12-25)', () => {
    const html = unitHtml();
    const top = html.slice(html.indexOf('<header class="hero">'), html.indexOf('</header>'));
    expect(top).toMatch(/data-share="gc" href="https:\/\/classroom\.google\.com\/share\?url=https%3A%2F%2Fchildrendoenglish\.com%2Funits%2Fjet-2%2Funit-3%2F"/);
  });
  it('each of the four share buttons is tagged with its channel', () => {
    const sec = shareSection(unitHtml());
    for (const ch of CHANNELS) expect(sec).toMatch(new RegExp(`class="share-btn" data-share="${ch}"`));
    expect(sec).toMatch(/data-share="wa" href="https:\/\/wa\.me\//);
    expect(sec).toMatch(/data-share="gc" href="https:\/\/classroom\.google\.com\//);
    expect(sec).toMatch(/data-share="teams" href="https:\/\/teams\.microsoft\.com\//);
    expect(sec).toMatch(/data-share="copy" data-copy="https:\/\/childrendoenglish\.com\/units\/jet-2\/unit-3\/"/);
    expect(sec).not.toMatch(/data-copy-list[^>]*data-share|data-share[^>]*data-copy-list/); // the list copy is sheet @ tsv already
  });

  it('a tap sends cta @ share-<channel>, once per channel per page view, never an act or a play click', () => {
    const sent = loadBeacon('/units/jet-2/unit-3/', shareSection(unitHtml()));
    for (const ch of CHANNELS) {
      const el = document.querySelector(`[data-share="${ch}"]`);
      el.addEventListener('click', (e) => e.preventDefault()); // jsdom: don't navigate the share links
      el.click();
      el.click();
    }
    expect(items(sent)).toEqual(CHANNELS.map((ch) => ({ e: 'cta', i: `share-${ch}` })));
    expect(sent.every((b) => ['en', 'he', 'es', 'ar'].includes(b.l))).toBe(true);
  });
});

describe('api/land accepts the share items on cta and still caps the shape', () => {
  beforeEach(() => { calls.length = 0; });
  it('share-<channel> passes; @ / ~ / over-long items are dropped', async () => {
    vi.resetModules();
    globalThis.process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../../api/land.js');
    const batch = [...CHANNELS.map((ch) => ({ e: 'cta', i: `share-${ch}` })), { e: 'cta', i: 'units_jet-2_unit-3' },
      { e: 'cta', i: 'share-wa@units' }, { e: 'cta', i: 'share-wa~1' }, { e: 'cta', i: 'x'.repeat(41) }];
    const r = { status: () => r, end: () => r };
    await handler({ method: 'POST', headers: { host: 'childrendoenglish.com', origin: 'https://childrendoenglish.com', 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' }, body: { batch, l: 'he' } }, r);
    const written = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
    expect(written.sort()).toEqual(['cta:share-copy', 'cta:share-gc', 'cta:share-teams', 'cta:share-wa', 'cta:units_jet-2_unit-3'].sort());
  });
});
