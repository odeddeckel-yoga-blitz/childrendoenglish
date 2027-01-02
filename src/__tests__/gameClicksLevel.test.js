// The in-game control counter (public/games/game-clicks.js) files every tap under the screen it was made on: game-l1, game-l2 …
// It cannot see inside a game, so it reads the level from a name the game puts on window. Letter Twins, Read It!, Rhyme Time
// and Sound Pairs kept their state private, the counter fell back to 1, and every tap on their later levels was filed under
// level 1: no level-2 row for any of them.
import { describe, it, expect, afterEach, vi } from 'vitest';
import fs from 'node:fs';

const CLICKS = fs.readFileSync('public/games/game-clicks.js', 'utf8');
const games = fs.readdirSync('public/games', { withFileTypes: true })
  .filter((d) => d.isDirectory() && fs.existsSync(`public/games/${d.name}/game.js`)).map((d) => d.name);
const source = (id) => fs.readFileSync(`public/games/${id}/game.js`, 'utf8');
// The names the counter reads, taken from its own level() function.
const NAMES = [...new Set([...CLICKS.matchAll(/if \(window\.([A-Z]+)\b/g)].map((m) => m[1]))];
const exposes = (id) => NAMES.some((n) => new RegExp(`window\\.${n}\\s*=`).test(source(id)));
// Sound Pairs is being rebuilt on its own branch, which must add the line itself (window.S=S next to its state).
// Take it off this list there: the second test fails as soon as the game has the line.
const WAITING = ['sound-pairs'];

// One page of a game whose state says "level index 1" (the second level); returns the screens the taps were filed under.
function screensFor(id, expose) {
  window.history.replaceState(null, '', `/games/${id}/`);
  document.body.innerHTML = '<div id="app"><button id="hear" class="hear">x</button></div>';
  const on = [];
  const add = vi.spyOn(document, 'addEventListener').mockImplementation((t, f) => on.push([t, f]));
  const win = vi.spyOn(window, 'addEventListener').mockImplementation(() => {});
  const tick = vi.spyOn(globalThis, 'setInterval').mockImplementation(() => 0);
  try {
    // The game's own state line and its own "put it on window" line, nothing else of the game.
    const state = /^var S=\{lvl:0[^\n]*$/m.exec(source(id));
    if (state) new Function(`${state[0]}\n${expose && /^window\.S=S;/m.test(source(id)) ? 'window.S=S;' : ''}\nS.lvl=1;`)();
    new Function(CLICKS)();
    for (const [t, f] of on) if (t === 'click') f({ target: document.querySelector('#hear') });
    return { screens: Object.keys(window.__cdeGameClicks()) };
  } finally { add.mockRestore(); win.mockRestore(); tick.mockRestore(); delete window.S; delete window.__cdeGameClicks; }
}
afterEach(() => { vi.restoreAllMocks(); window.history.replaceState(null, '', '/'); });

describe('the control counter knows the level of every game', () => {
  it('reads a name from window, and every game sets one of them', () => {
    expect(NAMES.length).toBeGreaterThan(15);
    expect(games.length).toBeGreaterThan(15);
    expect(games.filter((id) => !exposes(id) && !WAITING.includes(id))).toEqual([]);
  });
  it('the waiting list holds only games that still lack the line', () => {
    expect(WAITING.filter((id) => !games.includes(id) || exposes(id))).toEqual([]);
  });
  it.each(['letter-twins', 'read-it', 'rhyme-time', 'missing-letter', 'picture-bingo'])('%s: a tap on its second level is filed under level 2', (id) => {
    expect(screensFor(id, true).screens).toEqual(['game-l2']);
  });
  it('a game that keeps its state private is filed under level 1 (the fault this test guards)', () => {
    expect(screensFor('letter-twins', false).screens).toEqual(['game-l1']);
  });
});
