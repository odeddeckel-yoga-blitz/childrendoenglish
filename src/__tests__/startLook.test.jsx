// The app's first screens in the look of the home page (12-29): the same header and faces, the picture before the app has loaded
// is the start page itself, nothing old and blue is left, and what is counted keeps its names.
import { render, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { axe } from 'vitest-axe';
import { readFileSync } from 'node:fs';
import { componentIds } from '../../public/component-clicks.js';
import { CSS, header } from '../../scripts/hub/shell.mjs';
import { startCss, startHtml } from '../../scripts/start-html.mjs';
import { NAV, NAV_WORDS } from '../data/siteNav';
import { WORD_COUNT } from '../data/wordCount';
import { STEP_COUNT } from '../data/stepCount';
import { CATEGORIES } from '../data/words';
import { loadLocale } from '../utils/i18n';
import Menu from '../components/Menu';
import LandingPage from '../components/LandingPage';
import PlayerCreate from '../components/PlayerCreate';
import PlayerSelect from '../components/PlayerSelect';

afterEach(cleanup);
const f = vi.fn();
const stats = { totalQuizzes: 5, badges: [], wordProgress: { cat: { interval: 14 } }, wordMap: { cat: 1 } };
const menu = { stats, darkMode: false, soundEnabled: true, activePlayer: { id: '1', name: 'Alex', avatar: 'x', canRead: true }, todayCount: 12, onNavigate: f, onToggleDark: f, onToggleSound: f,
  onOpenProfilePicker: f, onSelectLanguage: f, onContinueCycle: f, onPickTopic: f, onOpenSpotlightWord: f, cycleInfo: { batch: 0, stage: 0, label: '', stages: 5, mastered: 0, totalBatches: 57 } };
const base = { learned: 12, name: 'Maya', gameName: 'Word Zapper', isNew: false, path: { num: 2, label: 'B', step: 2, total: 5, modeKey: 'stepAudio' }, onNext: f, onNotMe: f, onOpenPath: f };
const SCREENS = {
  landing: (lang) => <LandingPage lang={lang} onLanguageStart={f} onPrivacy={f} onTerms={f} onSelectLanguage={f} onOpenSpotlightWord={f} />,
  menuFirst: (lang) => <Menu {...menu} lang={lang} stats={{ totalQuizzes: 0, badges: [], wordProgress: {} }} />,
  menuOld: (lang) => <Menu {...menu} lang={lang} />,
  menuPath: (lang) => <Menu {...menu} lang={lang} homeNext={{ ...base, next: { kind: 'path' } }} />,
  menuMissed: (lang) => <Menu {...menu} lang={lang} homeNext={{ ...base, next: { kind: 'mreq', words: [{ id: 'cat' }, { id: 'dog' }, { id: 'sun' }] } }} />,
  menuGame: (lang) => <Menu {...menu} lang={lang} homeNext={{ ...base, next: { kind: 'game', game: 'word-zapper' } }} />,
  create: (lang) => <PlayerCreate lang={lang} onCreatePlayer={f} onBack={f} first />,
  select: (lang) => <PlayerSelect lang={lang} players={[{ id: '1', name: 'Alex', avatar: 'x' }, { id: '2', name: 'Noa', avatar: 'x' }]} activePlayerId="1" onSelectPlayer={f} onManage={f} onAddPlayer={f} />,
};
const show = (name, lang = 'en') => render(<main id="main-content">{SCREENS[name](lang)}</main>).container.firstChild;

// What public/component-clicks.js called every button and link of these screens before the new look, read from that version.
const COUNTED = {
  landing: `main-content.btn0 Language:|section0.btn0 Start|section0.btn1 EnglishLe|section0.btn2 עבריתממשק|section0.btn3 EspañolIn|nav0.link0 Band I wo|nav0.link1 Textbook|nav0.link2 Class Bat|nav0.link3 Printable|section2.btn0 spot-word|section2.card0 spot-game|section8.btn0 What age|section8.btn1 Is it rea|section8.btn2 Does it w|section8.btn3 Is there|section8.btn4 How many|section8.btn5 Can multi|section8.btn6 How does|nav1.link0 Vocabular|nav1.link1 Guides|nav1.link2 Printable|nav1.link3 About|footer0.btn0 Privacy P|footer0.btn1 Terms of`,
  menuFirst: `main-content.btn0 Mute soun|main-content.btn1 Dark mode|main-content.btn2 Language:|main-content.btn3 Playing as|main-content.btn4 continue|section0.btn0 spot-word|section0.card0 spot-game|nav0.card0 Play Game|nav0.btn0 Letter by Letter|nav0.btn1 Play Quiz|nav0.btn2 Learn Wor|nav0.btn3 Flashcard|main-content.btn5 Parent Da|main-content.btn6 Privacy P|main-content.btn7 Terms of`,
  menuOld: `main-content.btn0 Mute soun|main-content.btn1 Dark mode|main-content.btn2 Language:|main-content.btn3 Playing as|main-content.btn4 continue|section0.btn0 spot-word|section0.card0 spot-game|nav0.card0 Play Game|nav0.btn0 Letter by Letter|section1.btn0 Animals:|section1.btn1 Food: 0 k|section1.btn2 Home: 0 k|section1.btn3 Transport|section1.btn4 Nature: 0|section1.btn5 Colors: 0|section1.btn6 Numbers:|section1.btn7 Everyday:|section1.btn8 Clothing:|section1.btn9 School: 0|section1.btn10 Sports: 0|section1.btn11 Feelings:|section1.btn12 Toys: 0 k|nav0.btn1 Today5 mi|nav0.btn2 My Word L|nav0.btn3 Learning|nav0.btn4 Play Quiz|nav0.btn5 Learn Wor|nav0.btn6 Flashcard|nav0.btn7 Progress1|nav0.btn8 Badges0 e|main-content.btn5 Parent Da|main-content.btn6 Privacy P|main-content.btn7 Terms of`,
  menuPath: `main-content.btn0 Mute soun|main-content.btn1 Dark mode|main-content.btn2 Language:|main-content.btn3 Playing as|main-content.btn4 next|main-content.card0 Play Game|main-content.btn5 Letter by Letter|section0.btn0 spot-word|section0.card0 spot-game|section1.btn0 Animals:|section1.btn1 Food: 0 k|section1.btn2 Home: 0 k|section1.btn3 Transport|section1.btn4 Nature: 0|section1.btn5 Colors: 0|section1.btn6 Numbers:|section1.btn7 Everyday:|section1.btn8 Clothing:|section1.btn9 School: 0|section1.btn10 Sports: 0|section1.btn11 Feelings:|section1.btn12 Toys: 0 k|nav0.btn0 Today5 mi|nav0.btn1 Play Quiz|nav0.btn2 Learn Wor|nav0.btn3 Flashcard|nav0.btn4 Progress1|nav0.btn5 Badges0 e|main-content.btn6 My Word L|main-content.btn7 Learning|main-content.btn8 Parent Da|main-content.btn9 Privacy P|main-content.btn10 Terms of`,
  menuMissed: `main-content.btn0 Mute soun|main-content.btn1 Dark mode|main-content.btn2 Language:|main-content.btn3 Playing as|main-content.btn4 next|main-content.btn5 Not me|main-content.card0 Play Game|main-content.btn6 Letter by Letter|main-content.btn7 My pathSt|section0.btn0 spot-word|section0.card0 spot-game|section1.btn0 Animals:|section1.btn1 Food: 0 k|section1.btn2 Home: 0 k|section1.btn3 Transport|section1.btn4 Nature: 0|section1.btn5 Colors: 0|section1.btn6 Numbers:|section1.btn7 Everyday:|section1.btn8 Clothing:|section1.btn9 School: 0|section1.btn10 Sports: 0|section1.btn11 Feelings:|section1.btn12 Toys: 0 k|nav0.btn0 Today5 mi|nav0.btn1 Play Quiz|nav0.btn2 Learn Wor|nav0.btn3 Flashcard|nav0.btn4 Progress1|nav0.btn5 Badges0 e|main-content.btn8 My Word L|main-content.btn9 Learning|main-content.btn10 Parent Da|main-content.btn11 Privacy P|main-content.btn12 Terms of`,
  menuGame: `main-content.btn0 Mute soun|main-content.btn1 Dark mode|main-content.btn2 Language:|main-content.btn3 Playing as|main-content.card0 next|main-content.card1 Play Game|main-content.btn4 Letter by Letter|main-content.btn5 My pathSt|section0.btn0 spot-word|section0.card0 spot-game|section1.btn0 Animals:|section1.btn1 Food: 0 k|section1.btn2 Home: 0 k|section1.btn3 Transport|section1.btn4 Nature: 0|section1.btn5 Colors: 0|section1.btn6 Numbers:|section1.btn7 Everyday:|section1.btn8 Clothing:|section1.btn9 School: 0|section1.btn10 Sports: 0|section1.btn11 Feelings:|section1.btn12 Toys: 0 k|nav0.btn0 Today5 mi|nav0.btn1 Play Quiz|nav0.btn2 Learn Wor|nav0.btn3 Flashcard|nav0.btn4 Progress1|nav0.btn5 Badges0 e|main-content.btn6 My Word L|main-content.btn7 Learning|main-content.btn8 Parent Da|main-content.btn9 Privacy P|main-content.btn10 Terms of`,
  create: `main-content.btn0 Back to m|main-content.btn1 Select fo|main-content.btn2 Select ca|main-content.btn3 Select li|main-content.btn4 Select do|main-content.btn5 Select un|main-content.btn6 Select pa|main-content.btn7 Select fr|main-content.btn8 Select bu|main-content.btn9 Select st|main-content.btn10 Select ro|main-content.btn11 Select pa|main-content.btn12 Select mu|main-content.btn13 Start pla`,
  select: `main-content.btn0 Alex|main-content.btn1 Noa|main-content.btn2 Add Playe|main-content.btn3 Manage Pl`,
};

describe('what is counted keeps its name', () => {
  it.each(Object.keys(COUNTED))('%s', (name) => {
    show(name);
    const now = [...componentIds(document)].map(([e, id]) => [id, (e.dataset.spot ? `spot-${e.dataset.spot}` : e.getAttribute('aria-label') || e.textContent).trim().replace(/\s+/g, ' ')]);
    const was = COUNTED[name].split('|').map((s) => s.split(/ (.*)/));
    expect(now.map(([id]) => id)).toEqual(was.map(([id]) => id));
    const tapped = { continue: 'Continue learning', next: 'Next for you' };
    was.forEach(([id, text], i) => expect(now[i][1], id).toContain(tapped[text] || text));
  });
});

describe('one header', () => {
  it('its rules are the home page\'s, letter for letter', () => {
    const rules = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/#ffefc2/g, 'var(--hover)').matchAll(/(?<=^|[\n}])\s*(\.(?:hh|logo|site-head)(?: (?:a|svg))?(?::hover)?)\{([^}]*)\}/g)].map((m) => `${m[1]}{${m[2]}}`);
    const hub = rules(CSS.split('@media')[0]), app = rules(startCss());
    expect(hub).toHaveLength(6);
    for (const r of hub) expect(app).toContain(r);
  });
  it.each(['en', 'he'])('the same links and words on every first screen (%s)', async (lang) => {
    await loadLocale(lang);
    const d = document.createElement('div'); d.innerHTML = header(lang);
    const links = (el) => [...el.querySelectorAll('.logo, .site-head a')].map((a) => [a.getAttribute('href'), a.textContent]);
    expect(links(d)).toHaveLength(5);
    for (const name of Object.keys(SCREENS)) { expect(links(show(name, lang)), name).toEqual(links(d)); cleanup(); }
  });
  it('Spanish: the words of the Spanish pages\' own header', () => {
    const pages = readFileSync('scripts/generate-seo-pages.js', 'utf8').match(/\n {2}es: \{ dir: 'ltr', links: .*/)[0];
    for (const [href, key] of NAV.es.links) expect(pages).toContain(`['${href}', '${NAV_WORDS.es[key]}']`);
  });
});

describe('the picture before the app has loaded', () => {
  /** Tag, class and words of everything, without what only one of the two can have: handlers, ids, the tag of a button. */
  const shape = (el) => [...el.querySelectorAll('*')].filter((e) => !e.closest('svg') || e.tagName === 'svg').map((e) => `${e.tagName === 'BUTTON' ? 'SPAN' : e.tagName} ${e.tagName === 'svg' ? e.getAttribute('viewBox') : e.className} ${[...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join('').trim()}`);
  const html = () => startHtml(readFileSync('index.html', 'utf8')).replaceAll('%WORD_COUNT%', WORD_COUNT).replaceAll('%STEP_COUNT%', STEP_COUNT);
  it('is the start page, down to the language tiles', () => {
    const shell = new DOMParser().parseFromString(html(), 'text/html').querySelector('[data-shell] main');
    const app = show('landing');
    const top = (root) => [root.querySelector('.hh'), root.querySelector('h1'), root.querySelector('.lead'), root.querySelector('.now')].map(shape);
    expect(top(shell)).toEqual(top(app));
    expect(top(shell).flat().length).toBeGreaterThan(20);
    expect(shell.className).toBe('hb');
  });
  it('carries the faces and rules itself, and nothing of the old blue page', () => {
    expect(html()).toContain(startCss());
    expect(html()).not.toMatch(/%[A-Z]{2,}|#2563eb|#eff6ff|linear-gradient/);
    expect(readFileSync('vite.config.js', 'utf8')).not.toMatch(/#2563eb|#eff6ff/);
  });
});

describe('the first screens', () => {
  it('no blue, purple or green of the old look in them', () => {
    const old = /\b(bg|from|to|text|border|ring)-(blue|indigo|purple|sky|teal|emerald)-\d|bg-linear|\bglass\b/;
    for (const name of Object.keys(SCREENS)) {
      const bad = [...show(name).querySelectorAll('[class]')].filter((e) => !e.closest('[data-testid=mastery-map], .pick')).map((e) => e.getAttribute('class')).filter((c) => old.test(c));
      expect(bad, name).toEqual([]); cleanup();
    }
  });
  it('one main button, and it says how to go on', async () => {
    await loadLocale('he');
    const want = { landing: ['Start', 'התחילו'], menuFirst: ['Continue', 'המשך'], menuPath: ['Continue', 'המשך'], menuMissed: ['Start', 'התחילו'], menuGame: ['Play now', 'לשחק עכשיו'], create: ['Start playing', 'מתחילים לשחק'] };
    for (const [name, words] of Object.entries(want)) for (const [i, lang] of ['en', 'he'].entries()) {
      expect([...show(name, lang).querySelectorAll('.btn')].map((b) => b.textContent.trim()), name).toEqual([words[i]]); cleanup();
    }
  });
  it('the numbers on the start page are true, in every language', async () => {
    for (const lang of ['en', 'he', 'es']) {
      await loadLocale(lang);
      const said = [...show('landing', lang).querySelectorAll('.facts > span')].map((s) => Number(s.textContent.match(/\d+/)[0]));
      expect(said, lang).toEqual(lang === 'es' && said.length === 2 ? [WORD_COUNT, CATEGORIES.length] : [WORD_COUNT, CATEGORIES.length, STEP_COUNT]);
      cleanup();
    }
  });
  it('Hebrew: every English word and number has its own direction', async () => {
    await loadLocale('he');
    for (const name of Object.keys(SCREENS)) {
      const root = show(name, 'he'), walk = document.createTreeWalker(root, 4), loose = [];
      while (walk.nextNode()) { const n = walk.currentNode; if (/[A-Za-z]{2}|\d[-+]|\d.*\d/.test(n.data) && /[\u05d0-\u05ea]/.test(n.parentElement.textContent) && !n.parentElement.closest('bdi, [dir=ltr], svg, .num')) loose.push(n.data); }
      expect(loose, name).toEqual([]); cleanup();
    }
  });
  it('no accessibility fault (axe)', async () => {
    for (const name of ['landing', 'menuFirst', 'menuMissed', 'create', 'select']) { expect(await axe(show(name)), name).toHaveNoViolations(); cleanup(); }
  }, 60000);
  it('no emoji in their files', () => {
    for (const n of ['AppHeader', 'LandingPage', 'Menu', 'PlayerCreate', 'PlayerSelect', 'SpotlightCards', 'ClassWeekCard', 'MasteryMap']) {
      expect(readFileSync(`src/components/${n}.jsx`, 'utf8').match(/(?![©®™])[\p{Emoji_Presentation}\u{FE0F}]/gu), n).toBeNull();
    }
  });
});
