// The starter for new games (templates/next-game, templates/shared, tools/next-game): it works, it is not published, the script
// makes a game of it without touching another one, and every check of tools/next-game/check.mjs sees the fault it is there for.
import { describe, it, expect, afterAll, vi } from 'vitest';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import * as espree from 'espree';
import { check, checkPage, checkRules, checkTexts, leftovers, openPage, readGame, sharedFile, stuckClip } from '../../tools/next-game/check.mjs';
import { SHARED, create, keyOf } from '../../tools/next-game/new.mjs';
import { PLACES, missing } from '../../tools/next-game/places.mjs';
import { alike, bodyWords } from '../../tools/next-game/words.mjs';

vi.setConfig({ testTimeout: 60000 });   // a few seconds alone, much longer beside the other files
const ROOT = process.cwd(), DIR = join(ROOT, 'templates/next-game');
const STARTER = readGame(DIR, 'starter-game', ROOT);
// the starter with one thing changed: [file, from, to] …; what is changed must really be there
function plant(...edits) {
  const g = { ...STARTER, files: { ...STARTER.files }, shared: { ...STARTER.shared } };
  for (const [f, from, to] of edits) { const where = f in g.files ? g.files : g.shared; expect(where[f], `${f}: ${from}`).toContain(from); where[f] = where[f].replace(from, to); }
  return g;
}
const rules = (...e) => checkRules(plant(...e)).faults, texts = (...e) => checkTexts(plant(...e)), page = (...e) => checkPage(plant(...e));
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });

describe('the starter', () => {
  it('is a whole game without faults: rules, texts, and played to the end in three languages', async () => {
    const r = await check(STARTER);
    expect(r.faults).toEqual([]);
    expect(r.notes).toHaveLength(3);
  });
  it('is not published: nothing of it in public, in the lists of the site, or in the scripts that build pages', () => {
    const names = /starter-game|Starter Game|cde_starter_game|templates\/(next-game|shared)/;
    const files = [...walk('public').filter((f) => /\.(js|html|css|json|xml|txt)$/.test(f) && !SHARED.some((s) => f.endsWith(s))), ...walk('scripts').filter((f) => /\.(js|mjs|json)$/.test(f)), ...readdirSync('src/data').map((f) => join('src/data', f)), 'api/land.js', 'vercel.json'];
    expect(files.filter((f) => names.test(readFileSync(f, 'utf8')))).toEqual([]);
    expect(files.length).toBeGreaterThan(200);
  });
  it('the shared shell is one file: in templates/shared until the first game needs it, then in public/games', () => {
    for (const f of SHARED) expect([`templates/shared/${f}`, `public/games/${f}`].filter(existsSync), f).toHaveLength(1);
  });
  it('its scripts run in old school browsers (ES2019) and none has an emoji', () => {
    for (const [f, s] of [...Object.entries(STARTER.files), ...SHARED.map((f) => [f, readFileSync(sharedFile(ROOT, f), 'utf8')])]) {
      if (f.endsWith('.js')) expect(() => espree.parse(s, { ecmaVersion: 2019, sourceType: 'script' }), f).not.toThrow();
      expect(s.match(/\p{Extended_Pictographic}/gu), f).toBe(null);
    }
  });
  it('has no wording of its own: every text and every translated word is already in a game or the word bank', () => {
    const win = {}, has = (l) => new Set(readdirSync('public/games').filter((g) => existsSync(`public/games/${g}/l10n.js`)).flatMap((g) => { const w = {}; new Function('window', readFileSync(`public/games/${g}/l10n.js`, 'utf8'))(w); return Object.values(w.CDE_STRINGS[l]); }));
    new Function('window', STARTER.files['l10n.js'])(win); new Function('window', STARTER.files['data.js'])(win); new Function('window', readFileSync('public/games/word-bank.js', 'utf8'))(win);
    const own = win.CDE_STRINGS, base = new Function(`return ${STARTER.shared['game-shell.js'].match(/var TEXTS = (\{[\s\S]*?\n\});/)[1]}`)();
    for (const l of ['en', 'he', 'es']) { const known = has(l); expect(Object.values({ ...own[l], ...base[l] }).filter((s) => !known.has(s)), l).toEqual([]); }
    for (const [w, [he, es]] of Object.entries(win.CDE_DATA.WORDS)) expect(win.CDE_BANK.words.find((b) => b[1] === w).slice(2, 4), w).toEqual([he, es]);
    for (const l of ['en', 'he', 'es']) expect(Object.values(base[l]).flatMap((s) => bodyWords(s, l))).toEqual([]);
  });
});

describe('each check sees its fault', () => {
  it('one defensible answer', () => {
    expect(rules(['core.js', 'is: [w]', "is: w === 'train' ? [w, 'car'] : [w]"])[0]).toMatch(/^one answer \| level 2: "car" has 2 right answers \((car, train|train, car)\)$/);
    expect(rules(['core.js', 'if(id === R.ask[R.at])', "if(id === R.ask[R.at] || id === 'egg')"]).join()).toMatch(/one answer \| level 1: the game takes "egg" for "\w+", but by its own words that is not true/);
    expect(rules(['core.js', 'is: [w]', "is: w === 'egg' ? [w, 'cake'] : [w]"]).join()).toContain('"egg" is true for "cake", but the game calls it wrong');
    expect(rules(['data.js', "'umbrella', 'train'], show", "'umbrella', 'ship'], show"]).join()).toMatch(/one answer \| level 2: "(ship|boat)" beside "(ship|boat)": one picture can be both/);
    // several right answers are fine when the task means them: every one of them has to count
    expect(rules(['core.js', "{ by: 'ear',", "{ any: true, by: 'ear',"])).toEqual([]);
  });
  it('no simple rule wins: a place, the longest, always the same, and the shortcut the game names itself', () => {
    const ask = 'ask: mixed(show, rnd).slice(0, L.hear)', label = 'return { id: w, is: [w] }';
    expect(rules(['core.js', ask, 'ask: show.slice(0, L.hear)']).join()).toMatch(/simple rule \| level 1: place 1 is right in 100% of \d+ questions \(chance 18%\)/);
    // not only a rule that always wins: here the first picture leads in 3 of 10 rounds
    expect(rules(['core.js', ask, 'ask: (function(){ var a = mixed(show, rnd); return rnd() < .3 ? [show[0]].concat(a.filter(function(w){ return w !== show[0]; })) : a; })().slice(0, L.hear)']).join()).toMatch(/simple rule \| level 1: place 1 is right in 3\d% of \d+ questions \(chance 18%\)/);
    expect(rules(['core.js', label, "return { id: w, is: [w], label: w === R.ask[R.at] ? w + ', please, now' : w }"]).join()).toContain('the longest is right in 100%');
    expect(rules(['core.js', ask, "ask: show.indexOf('egg') < 0 ? mixed(show, rnd).slice(0, L.hear) : ['egg'].concat(mixed(show.filter(function(w){ return w !== 'egg'; }), rnd)).slice(0, L.hear)"]).join()).toMatch(/always "egg" is right in/);
    expect(rules(['core.js', ask, 'ask: (function(){ var s = Math.floor(rnd() * show.length); return show.concat(show).slice(s, s + L.hear); })()']).join()).toMatch(/own shortcut "neighbour" is right in/);
  });
  it('a player without any English does not finish a level by blind tapping', () => {
    expect(rules(['core.js', 'MISSES = 2', 'MISSES = 99']).join()).toMatch(/blind tapping \| level 1: \d+ of 100 children who tap at random finish it/);
    expect(rules(['data.js', 'show: 6, hear: 2', 'show: 3, hear: 1']).join()).toMatch(/blind tapping \| level 1/);
  });
  it('no sound-alikes where the ear decides; where the word is read they are fine', () => {
    const pair = ['data.js', "'umbrella', 'train'], show", "'train', 'pear', 'bear'], show"];
    expect(rules(pair).sort()).toEqual(['sound-alikes | level 2: "bear" and "pear" sound alike, and only the ear decides', 'sound-alikes | level 2: "pear" and "bear" sound alike, and only the ear decides']);
    expect(rules(pair, ['core.js', "{ by: 'ear', ask: R", "{ by: 'eye', ask: R"])).toEqual([]);
    for (const [a, b] of [['ship', 'sheep'], ['thirteen', 'thirty'], ['cap', 'cup'], ['sea', 'see'], ['mouth', 'mouse'], ['bed', 'bad'], ['van', 'fan']]) expect(alike(a, b), `${a} ${b}`).toBe(true);
    for (const [a, b] of [['cat', 'dog'], ['apple', 'banana'], ['cake', 'cage'], ['book', 'boat'], ['cat', 'cat'], ['tree', 'train']]) expect(alike(a, b), `${a} ${b}`).toBe(false);
  });
  it('no words for the body in the texts of three languages, the data and the page', () => {
    expect(texts(['l10n.js', 'Not that one.', 'Raise your hand.'], ['l10n.js', 'לא זאת.', 'ביד.'], ['l10n.js', 'Ese no.', 'La mano.'])).toEqual(['body words | en: "hand"', 'body words | he: "ביד"', 'body words | es: "mano"']);
    expect(texts(['index.html', 'nothing to lose', 'nothing for your feet'])).toEqual(['body words | en: "feet"']);
    for (const s of ['הספר ליד הבית', 'המפה בפנים', 'השלב הראשון']) expect(bodyWords(s, 'he'), s).toEqual([]);
    // the texts of the newest games: no false alarm
    for (const g of ['three-blue-cats', 'robot-chef', 'treasure-map']) { const w = {}; new Function('window', readFileSync(`public/games/${g}/l10n.js`, 'utf8'))(w); for (const l of ['en', 'he', 'es']) expect(Object.values(w.CDE_STRINGS[l]).flatMap((s) => bodyWords(s, l)), `${g} ${l}`).toEqual([]); }
  });
  it('every text key is used, asked for and there in every language; every clip exists at its newest address', async () => {
    expect(texts(['l10n.js', "en: { pick2:", "en: { pick: 'Tap an English word', pick2:"])).toEqual(['text keys | "pick" is missing in he', 'text keys | "pick" is missing in es', 'text keys | nobody asks for "pick" (Tap an English word)']);
    expect(await page(['data.js', "id: 'mix'", "id: 'zoo'"])).toContain('text keys | the page asks for "zoo", which is nowhere');
    expect(texts(['data.js', '/audio/car.mp3', '/audio/bus.mp3'], ['data.js', '/audio/tree.mp3', '/audio/treee.mp3'])).toEqual(['clips | /audio/bus.mp3 was recorded again: /audio/bus.mp3?v=2', 'clips | no file /audio/treee.mp3']);
  });
  it('a clip that fails brings the words, and the next round is heard again', async () => {
    const bad = 'show(); on(); } };';
    expect(await page(['game-shell.js', bad, 'S.snd = false; show(); on(); } };'])).toEqual(['failed clip | after one clip that failed the game stays silent']);
    const say = ['game-shell.js', 'voice(task.say); }', 'if(!window.MUTE) voice(task.say); }'];   // only the task stays silent, the words tapped still sound
    expect(await page(['game-shell.js', bad, 'window.MUTE = 1; show(); on(); } };'], say)).toEqual(['failed clip | after one clip that failed the game stays silent']);
    expect(await page(['game-shell.js', bad, 'window.MUTE = 1; show(); on(); } };'], ['game-shell.js', 'shown = !S.snd || mute; heard', 'shown = !S.snd || !!window.MUTE; heard'])).toEqual(['failed clip | after one clip that failed the next round is written, not said']);
    expect(await page(['game-shell.js', bad, 'on(); } };'])).toEqual(['failed clip | the clip failed and the words did not come']);
  });
  it('a clip that hangs costs one short look, brings the words, and is tried again until one moves', async () => {
    const stuck = async (...e) => { const out = new Set(); await stuckClip(plant(...e), out); return [...out]; };   // this one check alone: the others play every page to the end
    const reset = ['game-shell.js', 'function moved(){ stuck = mute = false; }', 'function moved(){}'];
    expect(await stuck(['game-shell.js', 'STUCK = 1500, SHORT = 400', 'STUCK = 1e9, SHORT = 1e9'])).toEqual([expect.stringContaining('stuck clip | two seconds after'), expect.stringMatching(/^stuck clip \| a round takes \d\d\.\d seconds of waiting for clips nobody hears, [23]\.\d with the sound off$/)]);
    expect(await stuck(['game-shell.js', 'past = true; show(); next(list.length); });', 'past = true; next(list.length); });'])).toEqual(['stuck clip | two seconds after a clip that hangs the words are not there']);
    expect(await stuck(['game-shell.js', 'busy = stuck = false; hush();', 'busy = false; hush();'], ['game-shell.js', 'start(); stuck = false; heard', 'start(); heard'])).toContain('stuck clip | after a clip that hung the game stays silent');
    expect(await stuck(reset)).toEqual(['stuck clip | the sound is back, but the next round is written, not said']);
  });
  it('the page: the task is not on the screen before it was heard, and right answers lead to the end', async () => {
    expect((await page(['game.js', "'<b>' + (i + 1) + '</b>'", "'<b>' + w + '</b>'"]))[0]).toMatch(/^page \| en, round 0:0: "\w+" can be read before it was heard$/);
    expect(await page(['game-shell.js', 'S.round = 0; if(last)', 'if(last)'])).toContain('page | en: 8 rounds were played, the levels have 6 + 6 + 6');
    expect((await page(['game.js', 'G.open();', '']))[0]).toMatch(/^page \| /);
  });
});

describe('the shared shell', () => {
  it('the stars of the level card go to a second row instead of off the card (a game of thirteen levels on a 320 px phone)', () => {
    expect(readFileSync(sharedFile(ROOT, 'game-shell.css'), 'utf8')).toMatch(/\.stars\{[^}]*flex-wrap:wrap[^}]*max-width:100%/);
  });
  const upTo = async (p, stop) => { for (let i = 0; i < 400 && !stop(); i++) { p.G.dbg.solveForTest(); await p.pass(400); } };
  it('after a level the next level is the one strong button; another game is a small offer below it, now and then; the end is the shared card', async () => {
    const p = await openPage(STARTER, 'en'), card = () => p.w.document.querySelector('#card');
    for (const [n, name, offers] of [[1, 'Things', 0], [2, 'All together', 1]]) {
      await upTo(p, () => !card().hidden);
      expect(card().querySelector('h2').textContent).toBe(`Level ${n} done!`);
      expect([...card().querySelectorAll('.primary')].map((b) => [b.id, b.classList.contains('nxt'), b.textContent.trim()])).toEqual([['nextLevelBtn', true, `Next level: ${name}`]]);
      expect(card().querySelectorAll('.cde-nx, a.txt')).toHaveLength(0);
      const a = [...card().querySelectorAll('a')]; expect(a).toHaveLength(offers);
      for (const x of a) expect(card().querySelector('#nextLevelBtn').compareDocumentPosition(x) & 4).toBe(4);
      expect(p.w.document.activeElement.id).toBe('nextLevelBtn');
      p.$('#nextLevelBtn').click(); await p.pass(50);
    }
    await upTo(p, () => !card().hidden);
    expect(p.$('.cde-end .cde-nx a').getAttribute('href')).toMatch(/^\/games\/[a-z-]+\/$/); expect(p.G.S.done).toEqual([0, 1, 2]);
    p.w.close();
  });
  it('heard first: a tap before the task was heard says it and is no try; a wrong try shows the words; the second one deals anew', async () => {
    const p = await openPage(STARTER, 'he'), first = p.G.task;
    expect([p.$('#task').textContent, p.$('#hearText').textContent]).toEqual(['הקשיבו, ואז בחרו 2 דברים לפי הסדר.', 'לחצו והקשיבו']);
    p.G.dbg.missForTest(); await p.pass(3000);
    expect([p.plays.length, p.G.shown, p.$('#clue').hidden]).toEqual([2, false, true]);
    p.G.dbg.missForTest();
    expect([p.G.shown, p.$('#task').textContent, p.$('#clue').textContent]).toEqual([true, first, 'לא זאת. הקשיבו שוב!']);
    p.$('#tr').click(); expect(p.$('#trans').textContent).toMatch(/^[֐-׿ ]+, [֐-׿ ]+$/);
    p.G.dbg.missForTest(); expect(p.G.busy).toBe(true); await p.pass(1900);
    expect([p.G.roundKey, p.G.busy, p.G.shown, p.$('#clue').hidden]).toEqual(['0:0', false, false, true]);
    p.w.close();
  });
  it('help is a clue: the sound of the next word, by the button and once by itself after 15 quiet seconds; no picture is marked', async () => {
    const p = await openPage(STARTER, 'en'), tray = () => p.$('#tray').innerHTML, before = tray(), next = `/audio/${p.G.task.split(', ')[0]}.mp3`;
    p.$('#help').click(); expect(p.plays).toEqual([next]);
    await p.pass(14000); expect(p.plays).toHaveLength(1);
    await p.pass(60000); expect(p.plays).toEqual([next, next]); expect([tray(), p.G.shown]).toEqual([before, false]);
    p.w.close();
  });
  it('sound off: no clip, the words are there, the game goes on', async () => {
    const p = await openPage(STARTER, 'en'); p.$('#snd').click();
    expect(p.G.shown).toBe(true);
    await upTo(p, () => p.G.roundKey === '0:2');
    expect([p.plays, p.G.roundKey, p.G.shown]).toEqual([[], '0:2', true]);
    p.w.close();
  });
  it('a sound output that hangs: the words after one look, the next round written at once and still tried; a tap on the loudspeaker brings the sound back', async () => {
    let hang = true; const p = await openPage(STARTER, 'en', { hangs: () => hang }), n = () => p.plays.length;
    p.$('#hear').click(); await p.pass(1200); expect(p.G.shown).toBe(false); await p.pass(600); expect([p.G.shown, n()]).toEqual([true, 1]);
    p.G.dbg.solveForTest(); await p.pass(400); expect(n(), 'known to hang: not asked in this round').toBe(1);
    await upTo(p, () => p.G.roundKey === '0:1'); expect(p.G.shown).toBe(true); expect(n()).toBe(2);
    hang = false; p.$('#hear').click(); await p.pass(3000); expect(n()).toBe(4);   // both words of the task
    await upTo(p, () => p.G.roundKey === '0:2'); expect(p.G.shown).toBe(false);
    p.w.close();
  });
  it('a slow line is not a hanging output, and normal play writes nothing', async () => {
    for (const load of [20, 3000]) {
      const p = await openPage(STARTER, 'en', { load }); p.$('#hear').click(); await p.pass(9000);
      expect([p.plays.length, p.G.shown], `${load} ms until the sound`).toEqual([2, false]); p.w.close();
    }
  });
  it('comes back where the child was; a broken save never stops the game', async () => {
    for (const [save, at] of [['{"lvl":1,"round":3,"done":[0],"snd":true}', '1:3'], ['{', '0:0'], ['{"lvl":9}', '0:0'], ['{"lvl":2,"round":77,"done":[1,55,"x"]}', '2:0'], ['null', '0:0'], ['{"lvl":0,"done":7}', '0:0']]) {
      const p = await openPage(STARTER, 'en', { saved: ['cde_starter_game', save] });
      expect([p.G.roundKey, p.errors], save).toEqual([at, []]); p.w.close();
    }
  });
  it('one voice: one Audio element and never the voice of the device', () => {
    const all = STARTER.shared['game-shell.js'] + STARTER.files['game.js'];
    expect(all.match(/new Audio\(/g)).toHaveLength(1); expect(all.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/speechSynthesis|cdeSay/);
  });
});

describe('a new game', () => {
  const root = mkdtempSync(join(tmpdir(), 'cde-new-game-'));
  afterAll(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'public/games'), { recursive: true });
  cpSync('templates/next-game', join(root, 'templates/next-game'), { recursive: true });
  for (const f of SHARED) cpSync(sharedFile(ROOT, f), join(root, 'templates/shared', f));
  for (const f of ['public/land-beacon.js', ...PLACES.map(([file]) => file)]) { mkdirSync(join(root, f, '..'), { recursive: true }); cpSync(f, join(root, f)); }
  mkdirSync(join(root, 'public/games/robot-chef'));

  it('is made by the script under its own name, without a fault but not finished; the shell moves to public once', async () => {
    const r = create(root, 'picnic-time', 'Picnic Time'), at = join(root, 'public/games');
    expect(r.moved).toEqual(SHARED); for (const f of SHARED) expect(existsSync(join(root, 'templates/shared', f)), f).toBe(false);
    expect(readdirSync(join(at, 'picnic-time')).sort()).toEqual(['core.js', 'data.js', 'game.js', 'index.html', 'l10n.js']);
    const files = readGame(join(at, 'picnic-time'), 'picnic-time', ROOT).files, all = Object.values(files).join('\n');
    expect(all).not.toMatch(/starter-game|Starter Game|cde_starter_game/); expect(all).toContain("KEY = 'cde_picnic_time'"); expect(all).toContain('<h1 class="vh">Picnic Time</h1>');
    const game = { ...readGame(join(at, 'picnic-time'), 'picnic-time', ROOT) };
    expect((await check(game)).faults).toEqual([]);
    expect(leftovers(game).join('\n')).toMatch(/index\.html: \d+ places[\s\S]*l10n\.js: no title/);
    // the second game leaves the shell alone
    writeFileSync(join(at, 'game-shell.css'), '/* mended */');
    expect(create(root, 'lost-kite', 'Lost Kite').moved).toEqual([]); expect(readFileSync(join(at, 'game-shell.css'), 'utf8')).toBe('/* mended */');
  });
  it('never takes the place of another: a folder, a name in a list, a topic page, a bad id', () => {
    const files = () => walk(join(root, 'public/games')).map((f) => [f, statSync(f).mtimeMs]), before = files();
    expect(() => create(root, 'robot-chef', 'Robot Chef')).toThrow('robot-chef exists already');
    expect(() => create(root, 'picnic-time', 'Picnic Time')).toThrow('exists already');
    expect(() => create(root, 'treasure-map', 'Treasure Map')).toThrow(/treasure-map is taken: it stands in src\/data\/arcadeGames\.js/);
    expect(() => create(root, 'animals', 'Animals')).toThrow('a topic page has this address');
    for (const id of ['', 'Picnic', '../x', 'a--b', '-a', 'a b', undefined]) expect(() => create(root, id, 'A Game'), String(id)).toThrow('is not an id');
    expect(() => create(root, 'new-game', '<b>')).toThrow('a name is needed');
    expect(files()).toEqual(before);
  });
  it('the list of places is true: the live games stand in every one of them, a new id in none', () => {
    for (const [id, key, except] of [['robot-chef', 'cde_rc', []], ['treasure-map', 'cde_tm', ['src/data/gameTopics.js']], ['three-blue-cats', 'cde_tbc', ['src/data/gameTopics.js']]]) expect(missing(ROOT, id, key).map((p) => p.file), id).toEqual(except);
    const open = missing(ROOT, 'picnic-time', keyOf('picnic-time'));
    expect(open.map((p) => p.file)).toEqual([...PLACES.map(([f]) => f), 'public/games/picnic-time/shot.webp']);
    expect(open.filter((p) => p.optional)).toHaveLength(2);
  });
});
