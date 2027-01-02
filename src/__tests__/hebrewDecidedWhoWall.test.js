// The Hebrew of Who Is It? and Word in the Wall as the owner decided it (2 January 2027): each changed line, word for word, so a
// later edit cannot bring back the old wording without this file failing; the two right-to-left fixes (the games page and the
// level name "a או i?"); and no Hebrew maqaf after ו/ב/ל in these games (a plain hyphen, as on the rest of the site).
// Grammar games: hebrewDecidedGrammar.test.js.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { heBidi } from '../../scripts/build-unit-pages.mjs';

const ROOT = process.cwd(), G = join(ROOT, 'public', 'games');
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
const SEO = read('scripts/generate-seo-pages.js');
/** the Hebrew text of one game on the Hebrew games page (HE_ARCADE_GAMES) */
const heDesc = (slug) => SEO.match(new RegExp(`\\{ slug: '${slug}', name: '[^']+', desc: '([^']+)' \\}`))[1];
/** the Hebrew line another game shows when it offers this one (next-game.js) */
const nextHe = (slug) => read('public/games/next-game.js').match(new RegExp(`'${slug}':\\{[^}]*?he:'([^']+)'`))[1];
const strings = (g) => { const w = {}; new Function('window', read(`public/games/${g}/l10n.js`))(w); return w.CDE_STRINGS; };

describe('Who Is It?: the Hebrew the owner decided', () => {
  it('row 1: the Hebrew games page says 8 levels, not 48 rounds', () => {
    expect(heDesc('who-is-it')).toBe('משחק לתיאור אנשים באנגלית: שואלים שאלות, שומעים תשובה ומגלים מי הילד או הילדה. בגדים, שיער, רגשות, he ו-she. 8 שלבים ומשחק בלי סוף.');
    expect(SEO).not.toContain('סיבובים ומשחק');
  });
  it('row 1, right to left: every English word of a description stands in its own <bdi>, so "she." and the 8 keep their side', () => {
    expect(SEO).toMatch(/const he = \(t\) => heBidi\(t\)/);
    const html = heBidi(heDesc('who-is-it'));
    expect(html).toContain('<bdi lang="en" dir="ltr">he</bdi> ו-<bdi lang="en" dir="ltr">she</bdi>. 8 שלבים');
    // the fault: a Latin word, a full stop and a number in one left-to-right run
    expect(html).not.toMatch(/she\. 8/);
    // the names the old helper isolated come out as before
    expect(heBidi('ב-Children Do English יש')).toBe('ב-<bdi lang="en" dir="ltr">Children Do English</bdi> יש');
    expect(heBidi('(TTS)')).toBe('(<bdi lang="en" dir="ltr">TTS</bdi>)');
  });
  it('row 2: when another game offers it', () => {
    expect(nextHe('who-is-it')).toBe('שואלים באנגלית ומגלים מי זה.');
  });
  it('row 3 (kept): the translated questions still begin with "האם"', () => {
    expect(read('public/games/who-is-it/l10n.js')).toContain('האם');
  });
});

describe('Word in the Wall: the Hebrew the owner decided', () => {
  let D;
  beforeEach(() => { const w = {}; new Function('window', read('public/games/word-in-the-wall/data.js'))(w); D = w.WITW_DATA; });
  it('rows 4-9: thin and heat changed; mop, ran, pat, hit, nap and sip kept', () => {
    const he = (w) => D.WORDS[w][0];
    expect(he('thin')).toBe('דק');
    expect(he('heat')).toBe('חום (כשחם)');
    expect([he('mop'), he('ran'), he('pat'), he('hit'), he('nap'), he('sip')]).toEqual(['מגב', 'רץ (אתמול)', 'ללטף', 'לחבוט', 'תנומה', 'לגימה']);
  });
  it('row 10: the count of words on the level card and the level list', () => {
    expect(strings('word-in-the-wall').he.been).toBe('מילים שכבר שיחקתם בהן: {n} מתוך {m}');
  });
});

describe('Word in the Wall, row 11: the level name "a או i?" reads right to left', () => {
  const DIR = join(G, 'word-in-the-wall'), src = (f) => readFileSync(join(DIR, f), 'utf8');
  function load(lang) {
    const html = src('index.html');
    document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/<script[\s\S]*?<\/script>/g, '');
    window.history.replaceState(null, '', `/games/word-in-the-wall/?lang=${lang}`);
    localStorage.clear();
    window.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
    delete window.CDE_WAY; delete window.CDE_PLAYING;
    const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    for (const f of ['../cde-l10n.js', '../fit.js', '../next-game.js', '../end-card.js', 'l10n.js', 'data.js', 'core.js', 'pics.js', 'art.js', 'game.js']) (0, eval)(src(f));
    state.mockRestore();
    document.dispatchEvent(new Event('DOMContentLoaded'));
  }
  beforeEach(() => {
    vi.stubGlobal('Audio', class { play() { return Promise.resolve(); } pause() {} });
    vi.stubGlobal('fetch', () => Promise.resolve({ blob: () => null }));
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it.each([['he', 'rtl', 'a או i?'], ['en', 'auto', 'a or i?'], ['es', 'auto', '¿a o i?']])('%s: dir %s, the two letters each in <bdi dir="ltr">', (lang, dir, text) => {
    load(lang);
    document.getElementById('lvl').click();
    const i = window.WITW.D.LEVELS.findIndex((L) => L.pair && L.pair.join('') === 'ai');
    const label = document.querySelector(`[data-lvl="${i}"] .nm > span`);
    expect(label.textContent).toBe(text);
    expect(label.getAttribute('dir')).toBe(dir);
    const bdi = [...label.querySelectorAll('bdi')];
    expect(bdi.map((b) => [b.textContent, b.getAttribute('dir')])).toEqual([['a', 'ltr'], ['i', 'ltr']]);
    if (lang === 'he') expect(document.querySelector('#card .been').textContent).toBe(`מילים שכבר שיחקתם בהן: 0 מתוך ${window.WITW_CORE.WORDS.length}`);
  });
});

describe('no Hebrew maqaf after ו/ב/ל in Who Is It? and Word in the Wall (row 14: a plain hyphen)', () => {
  it.each([
    'public/games/who-is-it/l10n.js', 'public/games/word-in-the-wall/l10n.js', 'public/games/word-in-the-wall/data.js',
    'public/games/next-game.js',
  ])('%s', (f) => {
    expect(read(f)).not.toMatch(/[ובל]־/);
  });
  it('the Hebrew games page texts of the two games', () => {
    for (const slug of ['who-is-it', 'word-in-the-wall']) expect(heDesc(slug)).not.toMatch(/־/);
  });
});
