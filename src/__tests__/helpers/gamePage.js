// Runs a static game page (public/games/<id>/) in jsdom: its body, then its own scripts in the order of the page.
// Audio is a stand-in that "plays" for 600 ms of the (fake) clock; the canvas draws nothing. Use with vi.useFakeTimers().
import fs from 'fs';
import path from 'path';
import { vi } from 'vitest';

const GAMES = path.resolve(import.meta.dirname, '../../../public/games');
export const read = (p) => fs.readFileSync(path.join(GAMES, p), 'utf8');
// the games with a start screen (Three Blue Cats starts with its world: threeBlueCatsPlay.test.js plays it)
export const gameIds = fs.readdirSync(GAMES).filter((d) => fs.existsSync(path.join(GAMES, d, 'game.js')) && read(`${d}/index.html`).includes('id="startBtn"'));

const ctx = new Proxy({}, { get: (_t, k) => (k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: () => true });
let undo = [];

export function openGame(id, search = '', { skip = [] } = {}) {
  closeGame();
  window.history.replaceState(null, '', `/games/${id}/${search}`);
  const html = read(`${id}/index.html`);
  const said = [];
  const swap = (o, k, v) => { const d = Object.getOwnPropertyDescriptor(o, k); undo.push(() => (d ? Object.defineProperty(o, k, d) : delete o[k])); Object.defineProperty(o, k, { configurable: true, writable: true, ...v }); };
  // a clip: playing until 600 ms of clock have passed since play() (pause() keeps what is left)
  const M = HTMLMediaElement.prototype, st = new WeakMap(), of = (el) => st.get(el) || st.set(el, { left: 600, at: null }).get(el);
  const left = (el) => { const s = of(el); return s.at == null ? s.left : s.left - (Date.now() - s.at); };
  swap(M, 'play', { value() { const s = of(this); if (left(this) <= 0) s.left = 600; else s.left = left(this); s.at = Date.now(); said.push(this.src.split('/audio/').pop()); return Promise.resolve(); } });
  swap(M, 'pause', { value() { const s = of(this); s.left = Math.max(0, left(this)); s.at = null; } });
  swap(M, 'load', { value() {} });
  for (const [k, get] of [['paused', (el) => of(el).at == null || left(el) <= 0], ['ended', (el) => left(el) <= 0], ['readyState', () => 4]]) {
    const d = Object.getOwnPropertyDescriptor(M, k); undo.push(() => (d ? Object.defineProperty(M, k, d) : delete M[k]));
    Object.defineProperty(M, k, { configurable: true, get() { return get(this); } });
  }
  swap(HTMLCanvasElement.prototype, 'getContext', { value: () => ctx });
  for (const [k, v] of [['clientWidth', 390], ['clientHeight', 664]]) Object.defineProperty(HTMLCanvasElement.prototype, k, { configurable: true, get: () => v });
  const RealImage = window.Image;
  window.Image = class { set src(u) { this.u = u; setTimeout(() => { this.naturalWidth = 512; this.naturalHeight = 384; this.complete = true; this.onload?.(); }, 0); } get src() { return this.u; } };
  undo.push(() => { window.Image = RealImage; });
  const timers = ['setTimeout', 'setInterval', 'clearTimeout', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame'].map((k) => [k, window[k]]);
  undo.push(() => timers.forEach(([k, f]) => { window[k] = f; }));
  const heard = [];
  for (const t of [window, document]) { const add = t.addEventListener, own = Object.hasOwn(t, 'addEventListener'); t.addEventListener = function (e, f, o) { heard.push([t, e, f, o]); return add.call(t, e, f, o); }; undo.push(() => { if (own) t.addEventListener = add; else delete t.addEventListener; }); }
  undo.push(() => heard.forEach(([t, e, f, o]) => t.removeEventListener(e, f, o)));

  document.documentElement.className = ''; document.documentElement.removeAttribute('dir');
  document.body.innerHTML = html.slice(html.indexOf('<body'), html.indexOf('</body>')).replace(/<body[^>]*>/, '').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
  // a script without defer (go-on.js) runs while the page is read, so before the others
  for (const src of [/<script src="(\.[^"]+)"><\/script>/g, /<script src="(\.[^"]+)" defer><\/script>/g].flatMap((re) => [...html.matchAll(re)].map((m) => m[1]))) {
    if (skip.some((s) => src.endsWith(s))) continue;
    new Function(read(path.join(id, src)))();
  }
  return { said, start: () => document.getElementById('startBtn').click() };
}
export function closeGame() {
  undo.reverse().forEach((f) => f()); undo = [];
  document.body.innerHTML = ''; document.head.querySelectorAll('style,script').forEach((s) => s.remove());
  document.documentElement.className = '';
  for (const k of ['CDE_GO', 'CDE_WAY', 'CDE_NOW', 'CDE_LEVEL', 'CDE_END', 'CDE_STRINGS', 'CDE_LANG', 'CDE_GAME_TOPICS', 'CDE_BANK', 'CDE_WORDMEM', 'CDE_WORD', 'cdeSay', 'cdeSayDone', 'cdeHush', 'cdePreload', 'cdeWatch', 'cdeNoSound', 'CDE_DRAWN',
    'WZ', 'SF', 'CC', 'OO', 'WM', 'OPP', 'TF', 'FE', 'SB', 'BS', 'SS', 'LD', 'SL', 'ML', 'PB', 'S', 'GR', 'GR_BANK', 'CDE_GRAMMAR', 'WI_SCENE']) delete window[k];
}
export const tick = async (ms = 0) => { await vi.advanceTimersByTimeAsync(ms); };
