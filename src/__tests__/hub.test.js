// The hub (owner 12-25): "/", /he/, /games/, /he/english-games/ and the topic pages /games/<topic>/. The tables in src/data
// (gameHub.js, gameTopics.js) promise things about the games; here each promise is checked against the game itself, and every
// link on the built pages against a page that exists.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { WORDS, CATEGORIES } from '../data/words.js';
import { SPOTLIGHT_GAMES, HUB_ONLY_GAMES } from '../data/arcadeGames.js';
import { GAME_HUB, SKILLS, GRADE_GROUPS, WHO_WALL_SINCE, GRAMMAR_SINCE, BE_HAVE_SINCE } from '../data/gameHub.js';
import { GAME_TOPICS } from '../data/gameTopics.js';
import { MIN_TOPIC_WORDS, gameOnTopic, howTopic, topicPath, topicSlug } from '../data/topicPages.js';
import { gameWords } from '../../scripts/game-first.mjs';
import { ART } from '../../scripts/hub/art.mjs';
import { TOPICS, T } from '../../scripts/hub/text.mjs';
import { heb, groupsOf } from '../../scripts/hub/shell.mjs';
import { byPlays, startHere, dayTurns, strong, isNew } from '../../scripts/hub/rank.mjs';
import { hubContext } from '../../scripts/hub/context.mjs';
import { appShell } from '../../scripts/app-shell.mjs';

const ROOT = join(import.meta.dirname, '..', '..');
const GAMES = [...SPOTLIGHT_GAMES, ...HUB_ONLY_GAMES];
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
const EMOJI = /\p{Extended_Pictographic}/u;
const vercel = JSON.parse(read('vercel.json'));

/** What a game itself says it can do with a topic: the topics of its ?topic= picker, or null when it has none. */
function ownTopics(src) {
  if (!/get\('topic'\)/.test(src)) return null;
  const list = src.match(/TOPICS\s*=\s*\[([^\]]*)\]/);
  if (list) return [...list[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
  const map = src.match(/TOPICS\s*=\s*\{([\s\S]*?)\n\};/);
  return map ? [...map[1].matchAll(/^\s*([a-z]+):\s*\[/gm)].map((m) => m[1]) : null;
}
/** Problems of one table entry against the game's source (used on the real table and on broken copies of it). */
function topicProblems(table, srcOf, idsOf) {
  const bad = [];
  for (const [game, topics] of Object.entries(table)) {
    if (Array.isArray(topics)) { // a plain list = every game takes ?topic=; gameTopics.test.js of the games plays each entry
      if (!existsSync(join(ROOT, 'src/__tests__/gameTopics.test.js'))) bad.push(`${game}: a plain list, and no test that plays it`);
      bad.push(...topics.filter((t) => !CATEGORIES.includes(t)).map((t) => `${game}: ${t} is not a category`));
      continue;
    }
    const src = srcOf(game);
    if (!src) { bad.push(`${game}: no such game`); continue; }
    for (const [topic, how] of Object.entries(topics)) {
      if (!CATEGORIES.includes(topic)) bad.push(`${game}: ${topic} is not a category`);
      else if (how === true && !ownTopics(src)?.includes(topic)) bad.push(`${game}: takes no ?topic=${topic}`);
      else if (how === 'words' && (!/get\('words'\)/.test(src) || idsOf(game, topic).length < MIN_TOPIC_WORDS)) bad.push(`${game}: too few ${topic} words for ?words=`);
      else if (![true, 'all', 'words'].includes(how)) bad.push(`${game}: ${topic} = ${how}`);
    }
  }
  return bad;
}
const srcOf = (g) => { const f = join(ROOT, 'public/games', g, 'game.js'); return existsSync(f) ? readFileSync(f, 'utf8') : null; };
const idsOf = (g, topic) => { const known = gameWords(ROOT, g); return WORDS.filter((w) => w.category === topic && known.has(w.id)).map((w) => w.id); };

describe('the tables', () => {
  it('every game on the site has its line, skill, grades and pictures, in English and Hebrew, with no emoji', () => {
    const skills = new Set(SKILLS.map((s) => s.key));
    for (const { id } of GAMES) {
      const h = GAME_HUB[id];
      expect(h, `${id}: no entry in src/data/gameHub.js`).toBeTruthy();
      expect(skills.has(h.skill), id).toBe(true);
      expect(h.grades[0] >= 1 && h.grades[1] <= 6 && h.grades[0] <= h.grades[1], id).toBe(true);
      expect(h.pics, id).toHaveLength(3);
      for (const p of h.pics) expect(p[0] === '@' ? !!ART[p.slice(1)] : existsSync(join(ROOT, 'public/images', `${p}.webp`)), `${id}: ${p}`).toBe(true);
      expect(h.en && h.he, id).toBeTruthy();
    }
    expect(JSON.stringify([GAME_HUB, SKILLS, T, TOPICS, ART])).not.toMatch(EMOJI);
  });

  it('the pictures on the cards are photos or our own drawings, never an emoji picture', () => {
    const src = JSON.parse(read('scripts/IMAGE_SOURCES.json'));
    const used = GAMES.flatMap(({ id }) => GAME_HUB[id].pics).filter((p) => p[0] !== '@');
    expect(used.filter((p) => /emoji/.test((src.images || src)[p]?.source || ''))).toEqual([]);
  });

  it('gameTopics.js: every pair is something the game really does', () => {
    expect(topicProblems(GAME_TOPICS, srcOf, idsOf)).toEqual([]);
  });
  it('...and the check fails on a wrong table', () => {
    const wrong = (t) => topicProblems(t, srcOf, idsOf).length;
    expect(wrong({ 'word-memory': { sports: true } })).toBe(1); // no such topic in the game
    expect(wrong({ 'read-it': { animals: true } })).toBe(1); // the game takes no topic at all
    expect(wrong({ 'word-zapper': { numbers: 'words' } })).toBe(1); // it knows no number words
    expect(wrong({ 'word-zapper': { cars: true } })).toBe(1); // not a category
    expect(wrong({ 'no-game': { animals: true } })).toBe(1);
  });

  it('a game address on a topic: ?topic=, ?words=, or nothing; null when the table does not have the pair', () => {
    expect(howTopic(['animals', 'food'], 'food')).toBe(true); expect(howTopic(['animals'], 'food')).toBe(false); // the plain-list shape
    for (const { id } of GAMES) for (const c of CATEGORIES) {
      const how = howTopic(GAME_TOPICS[id], c), href = gameOnTopic(id, c, { idsOf });
      const want = how === true ? `/games/${id}/?topic=${c}` : how === 'all' ? `/games/${id}/` : how === 'words' ? `/games/${id}/?words=${idsOf(id, c).join(',')}` : null;
      expect(href, `${id} ${c}`).toBe(want);
      if (how === 'words') expect(href.split(',').length).toBeGreaterThanOrEqual(MIN_TOPIC_WORDS);
    }
    expect(gameOnTopic('word-memory', 'animals', { lang: 'he' })).toBe('/games/word-memory/?topic=animals&lang=he');
    expect(gameOnTopic('no-game', 'animals')).toBeNull();
    const short = Object.entries(GAME_TOPICS).flatMap(([g, l]) => (Array.isArray(l) ? [] : Object.entries(l).filter(([, h]) => h === 'words').map(([c]) => [g, c])))[0];
    if (short) expect(gameOnTopic(...short, { idsOf: () => ['cat', 'dog'] })).toBeNull(); // too few words: no link
  });

  it('a topic page never takes the address of a game, and land-beacon.js knows the same list', () => {
    for (const c of CATEGORIES) expect(existsSync(join(ROOT, 'public/games', topicSlug(c))), c).toBe(false);
    const re = new RegExp(read('public/land-beacon.js').match(/var TOPIC_PAGE = \/(.+)\/;/)[1]);
    for (const c of CATEGORIES) expect(re.test(topicPath(c)), c).toBe(true);
    for (const { id } of GAMES) expect(re.test(`/games/${id}/`), id).toBe(false);
  });
});

describe('order and game of the day', () => {
  const snap = { games: { a: 1 } };
  it('start here: most opened first, six for each grade and for All, only games that fit', () => {
    const list = startHere(byPlays(GAMES, JSON.parse(read('src/data/cde-stats.json'))));
    for (const key of ['all', ...GRADE_GROUPS.map((g) => g.key)]) {
      const mine = list.filter((x) => x.groups.includes(key));
      expect(mine.length, key).toBe(6);
      if (key !== 'all') for (const x of mine) expect(groupsOf(x.game.id), x.game.id).toContain(key);
    }
  });
  it('a new game leads Start here for 30 days, for the grades it fits, and then takes its place by plays', () => {
    const fresh = GAMES.filter((g) => GAME_HUB[g.id].since).map((g) => g.id), old = GAMES.filter((g) => !fresh.includes(g.id));
    expect(fresh).toContain('three-blue-cats');
    const on = (d) => startHere(byPlays(GAMES, null), 6, { generatedAt: d });
    // six places for every grade: the new games take them first, and with more than six new ones the others wait for a place
    for (const key of ['all', ...GRADE_GROUPS.map((g) => g.key)]) {
      const six = on('2027-01-10').filter((x) => x.groups.includes(key)).map((x) => x.game.id), fit = fresh.filter((id) => key === 'all' || groupsOf(id).includes(key)), n = Math.min(6, fit.length);
      expect(six, key).toHaveLength(6); expect(six.slice(0, n).filter((id) => !fit.includes(id)), key).toEqual([]);
    }
    expect(on('2027-01-10').find((x) => x.game.id === 'three-blue-cats').groups).toEqual(['all', 'g12', 'g3', 'g4', 'g56']);
    expect(fresh).not.toContain(on('2027-03-01')[0].game.id);
    for (const { id } of old) expect(isNew(id, { generatedAt: '2027-01-10' }), id).toBe(false);
  });
  it('games that go live together share one day, set in one place', () => {
    for (const [day, ids] of [[WHO_WALL_SINCE, ['who-is-it', 'word-in-the-wall']], [GRAMMAR_SINCE, ['where-is-it', 'pronoun-swap', 'yesterday-i']], [BE_HAVE_SINCE, ['am-is-are', 'have-or-has']]]) {
      expect(day).toMatch(/^20\d\d-\d\d-\d\d$/); expect(new Set(ids.map((id) => GAME_HUB[id].since))).toEqual(new Set([day]));
    }
  });
  it('byPlays follows the counts', () => {
    const s = { games: { 'read-it': { opens: 9 }, 'word-zapper': { opens: 3 } } };
    expect(byPlays(GAMES, s).slice(0, 2).map((g) => g.id)).toEqual(['read-it', 'word-zapper']);
    expect(byPlays(GAMES, snap)).toHaveLength(GAMES.length);
  });
  it('a grade has at least five games to take turns; a game children leave at once is not among them', () => {
    const real = JSON.parse(read('src/data/cde-stats.json'));
    for (const [k, ids] of Object.entries(dayTurns(GAMES, real))) {
      expect(ids.length, k).toBeGreaterThanOrEqual(5);
      expect(new Set(ids).size).toBe(ids.length);
    }
    const weak = { games: { 'word-zapper': { opens: 100, lvl: 10 } } };
    expect(strong(weak, 'word-zapper')).toBe(false);
    expect(Object.values(dayTurns(GAMES, weak)).flat()).not.toContain('word-zapper');
    expect(strong({ games: { 'word-zapper': { opens: 5, lvl: 0 } } }, 'word-zapper')).toBe(true); // too few opens to judge
  });
});

describe('Hebrew text keeps its order', () => {
  it('English and numbers get their own direction; entities stay whole', () => {
    expect(heb('שיתוף ב-Google Classroom')).toBe('שיתוף ב-<bdi dir="ltr">Google Classroom</bdi>');
    expect(heb('73 מילים')).toBe('<bdi dir="ltr">73</bdi> מילים');
    expect(heb('חיות & צמחים')).toBe('חיות &amp; צמחים');
  });
});

describe('the app moved from "/" to /app', () => {
  it('every app address is served by the app page, and the hub is served at "/"', () => {
    expect(vercel.rewrites.length).toBeGreaterThan(10);
    expect(vercel.rewrites.filter((r) => r.destination !== '/app/index.html')).toEqual([]);
    expect(vercel.rewrites.some((r) => r.source === '/app')).toBe(true);
    expect(vercel.rewrites.some((r) => r.source === '/')).toBe(false);
  });
  it('the app page is not a search result; the hub keeps the owner tags', () => {
    const out = appShell(read('index.html'));
    expect(out).toContain('content="noindex, follow"');
    expect(out).not.toMatch(/hreflang|FAQPage/);
    expect(out).toContain('id="root"');
    expect(() => appShell('<html></html>')).toThrow();
  });
});

// ---- the built pages ----
let dist;
const page = (p) => readFileSync(join(dist, p, 'index.html'), 'utf8');
const HUBS = ['/', '/he/', '/games/', '/he/english-games/'];
const ALL = [...HUBS, '/he/first-reading/', ...CATEGORIES.flatMap((c) => [topicPath(c), topicPath(c, 'he')])];
beforeAll(() => {
  dist = mkdtempSync(join(tmpdir(), 'cde-hub-'));
  execFileSync('node', [join(ROOT, 'scripts/generate-seo-pages.js')], { cwd: ROOT, env: { ...process.env, CDE_SEO_DIST: dist }, stdio: 'pipe' });
}, 240000);
afterAll(() => rmSync(dist, { recursive: true, force: true }));

const main = (html) => html.slice(html.indexOf('<main'), html.indexOf('</main>'));
const unesc = (s) => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const APP = new Set(vercel.rewrites.map((r) => r.source));
const LATER = /^\/(image-credits|printable-worksheets)\//; // built by the scripts that run after this one
/** Links on a page that lead nowhere: a missing page, a missing part of a page, a game that ignores its topic. */
function deadLinks(html, has, partOf) {
  return [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => unesc(m[1])).filter((h) => h.startsWith('/') || h.startsWith('#')).filter((h) => {
    const u = new URL(h, 'https://x/');
    if (h.startsWith('#')) return !html.includes(`id="${h.slice(1)}"`);
    if (APP.has(u.pathname)) return u.searchParams.has('practice') && !['mix', ...CATEGORIES].includes(u.searchParams.get('practice'));
    if (!has(u.pathname)) return true;
    return !!u.hash && !partOf(u.pathname).includes(`id="${u.hash.slice(1)}"`);
  });
}
const has = (p) => LATER.test(p) || ['index.html', ''].some((f) => existsSync(join(dist, p, f)) || existsSync(join(ROOT, 'public', p, f)));
const PARTS = (p) => (existsSync(join(dist, p, 'index.html')) ? page(p) : '');

describe('the built hub pages', () => {
  it('every link on them opens something that exists', () => {
    for (const p of ALL) expect(deadLinks(page(p), has, PARTS), p).toEqual([]);
  });
  it('...and a wrong link is caught', () => {
    expect(deadLinks('<a href="/games/no-such-topic/">x</a><a href="#nope">y</a><a href="/app?practice=cars">z</a><a href="/games/#nope">w</a>', has, PARTS)).toHaveLength(4);
  });

  it('a link in the text below the hub is in a sentence or a heading of its own, never a bare list entry: those are lower than a finger', () => {
    for (const p of ALL) {
      const d = new DOMParser().parseFromString(page(p), 'text/html');
      expect([...d.querySelectorAll('.prose a')].filter((a) => !a.closest('p, h3, details') && !a.matches('.btn, .share')).map((a) => a.outerHTML), p).toEqual([]);
    }
  });

  it('no emoji and no emoji picture; one h1; a title, a description and an address of their own', () => {
    const src = JSON.parse(read('scripts/IMAGE_SOURCES.json'));
    const seen = new Set();
    for (const p of ALL) {
      const html = page(p);
      expect(main(html).match(EMOJI), p).toBeNull();
      const ids = [...html.matchAll(/src="\/thumbs\/([^".]+)\.webp"/g)].map((m) => m[1]);
      expect(ids.filter((id) => /emoji/.test((src.images || src)[id]?.source || '') || !existsSync(join(ROOT, 'public/images', `${id}.webp`))), p).toEqual([]);
      expect(html.match(/<h1/g), p).toHaveLength(1);
      expect(html, p).toContain(`<link rel="canonical" href="https://childrendoenglish.com${p}" />`);
      const title = html.match(/<title>([^<]+)</)[1];
      expect(seen.has(title), title).toBe(false); seen.add(title);
      expect(html, p).not.toMatch(/undefined|\{(n|topic|game|words|pics)\}|native/);
      expect(html, p).not.toMatch(/<script(?![^>]*(src=|application\/ld\+json))/); // CSP: no inline script
    }
  });

  it('the hub is all there in the first response: the day\'s game, start here, topics, skills, learn, book, class', () => {
    for (const [p, topics] of [['/', CATEGORIES.map((c) => topicPath(c))], ['/he/', CATEGORIES.map((c) => topicPath(c, 'he'))]]) {
      const html = main(page(p));
      const day = JSON.parse(read('src/data/spotlight.json')).game.id;
      expect(html, p).toMatch(new RegExp(`class="day main" data-id="${day}"`));
      expect((html.match(/class="g [^"]*s-all/g) || []).length, p).toBe(6);
      for (const t of topics) expect(html, `${p} ${t}`).toContain(`href="${t}"`);
      expect(html).toContain('/units/'); expect(html).toContain('/battle/'); expect(html).toContain('/app?practice=mix');
      expect(html).toContain('classroom.google.com/share?url=');
      // the order the owner approved
      const at = ['id="grades"', 'id="back"', 'class="day main"', 'id="start"', 'id="topics"', 'id="skills"', '/app?practice=mix', 'id="adults"'].map((x) => html.indexOf(x));
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
  });

  it('fonts: every page loads what its first screen shows, the real faces come in, and a stand-in of the same width waits for them', () => {
    for (const p of ALL) {
      const html = page(p), he = p.startsWith('/he/');
      const pre = [...html.matchAll(/rel="preload" as="font"[^>]*href="\/fonts\/([a-z-]+)\.woff2" crossorigin/g)].map((m) => m[1]).sort();
      expect(pre, p).toEqual((he ? ['fredoka-hebrew', 'fredoka-latin', 'rubik-hebrew'] : ['fredoka-latin', 'rubik-latin']));
      expect(html.match(/font-display:swap/g), p).toHaveLength(4);
      expect(html, p).not.toContain('font-display:optional');
      expect(html.match(/;size-adjust:/g), p).toHaveLength(4);
      // every use of a face names its stand-in right after it
      expect([...html.matchAll(/(?:font-family:|\d(?:px|%)[^;{}]*? )(Fredoka|Rubik),(.{0,13})/g)].filter((m) => !m[2].startsWith(`"${m[1]} F"`)), p).toEqual([]);
    }
  });

  it('"/" keeps the owner tags of the search consoles and the site data', () => {
    const html = page('/');
    for (const t of ['msvalidate.01', 'google-site-verification', '"@type":"Organization"', '"@type":"WebSite"', 'hreflang="he" href="https://childrendoenglish.com/he/"']) expect(html, t).toContain(t);
  });

  it('/he/, /he/english-games/ and /games/ keep the title and the heading people find them with', () => {
    expect(page('/he/')).toContain('<title>לימוד אנגלית לילדים בחינם | Children Do English - אוצר מילים, חידונים ומשחקים</title>');
    const h1 = page('/he/').match(/<h1>(.*?)<\/h1>/)[1];
    expect(h1.replace(/<[^>]+>/g, '')).toBe('לימוד אנגלית לילדים — בחינם ובכיף!');
    expect(h1).toContain('nowrap">לילדים —</span>'); // the dash never starts a line
    expect(page('/he/english-games/')).toContain('<h1>משחקים ללימוד אנגלית לילדים</h1>');
    expect(page('/games/')).toContain('<title>Free English Vocabulary Games for Kids — Play Online, No Sign-Up | Children Do English</title>');
    expect(page('/games/')).toContain('<h1>Free English Vocabulary Games for Kids</h1>');
  });

  it('/games/ and /he/english-games/ list every game once, each with a real link', () => {
    for (const [p, q] of [['/games/', ''], ['/he/english-games/', '?lang=he']]) {
      const html = page(p);
      for (const { id } of GAMES) expect(html.split(`<a class="g" style="--c:${GAME_HUB[id].color}" href="/games/${id}/${q}"`).length - 1, `${p} ${id}`).toBe(1);
    }
  });

  it('a topic page shows its games first, then every word of the topic that has a recording, and only those', () => {
    const ctx = hubContext(ROOT);
    for (const c of CATEGORIES) for (const lang of ['en', 'he']) {
      const html = main(page(topicPath(c, lang)));
      const words = [...html.matchAll(/class="w" data-a="([^"]+)"/g)].map((m) => m[1]);
      expect(words.length, c).toBe(ctx.byTopic[c].length);
      expect(words.length, c).toBeGreaterThan(20);
      expect(words.filter((a) => !existsSync(join(ROOT, 'public/audio', `${a}.mp3`))), c).toEqual([]);
      expect(html.indexOf('class="g"')).toBeLessThan(html.indexOf('class="w"'));
      expect(html).toContain(`practice=${c}`);
    }
  });

  it('English and Hebrew topic pages name each other, and not a page that does not answer back', () => {
    for (const c of CATEGORIES) for (const lang of ['en', 'he']) {
      const html = page(topicPath(c, lang));
      for (const l of ['en', 'he']) expect(html, c).toContain(`hreflang="${l}" href="https://childrendoenglish.com${topicPath(c, l)}"`);
      expect(html, c).not.toContain('hreflang="es"');
    }
  });

  it('the word list of a topic links to its games, one line, near the top; title and heading stay', () => {
    for (const c of CATEGORIES) {
      const html = page(`/vocabulary/${c}/`);
      expect(html.split(`class="topic-link" href="${topicPath(c)}"`).length, c).toBe(2);
      expect(html.indexOf('class="topic-link"'), c).toBeLessThan(html.indexOf('class="grid"'));
      expect(html, c).toMatch(/<title>[^<]+: English Vocabulary for Kids — Free, No Sign-Up<\/title>/);
    }
  });

  it('a link that promises the app goes to the app, not to the hub', () => {
    const files = readdirSync(join(dist, 'vocabulary/animals')).slice(0, 5).map((d) => `/vocabulary/animals/${d}/`).filter((p) => existsSync(join(dist, p, 'index.html')));
    for (const p of [...files, '/vocabulary/', '/printable-flashcards/', '/vocabulary/animals/hebrew/']) expect(page(p), p).not.toContain('href="/?utm_');
  });

  it('the first stories to read are linked from the Hebrew home, the pages of grades 1-2 and ages 6-8, and the list of readings', () => {
    for (const p of ['/he/', '/he/grade-1/', '/he/grade-2/', '/he/english-games/ages-6-8/', '/band-1/reading/']) expect(page(p), p).toContain('href="/he/first-reading/"');
    for (const p of ['/he/grade-3/', '/es/', '/es/lecturas/']) expect(page(p), p).not.toContain('/he/first-reading/');
  });

  it('sitemap: every hub page is in it, the app page is not', () => {
    mkdirSync(join(dist, 'app'), { recursive: true });
    writeFileSync(join(dist, 'app/index.html'), appShell(read('index.html')));
    execFileSync('node', [join(ROOT, 'scripts/generate-sitemap.js')], { cwd: ROOT, env: { ...process.env, CDE_SEO_DIST: dist }, stdio: 'pipe' });
    const map = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
    const missing = (list) => list.filter((p) => !map.includes(`<loc>https://childrendoenglish.com${p}</loc>`));
    expect(missing(ALL)).toEqual([]);
    expect(missing(['/app/', '/games/no-such/'])).toHaveLength(2);
  });
});
