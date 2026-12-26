/** @module appHistory — one browser-history entry per screen a Back press should stop at (review 12-22).
 *
 * A run (loading → quiz → result → ladder → next step …) is ONE entry: the first run screen is pushed, every later one
 * replaces it. So Back in a run lands on the screen it was opened from, and leaving a run inside the app steps back over
 * that entry instead of leaving a copy behind (a copy = an extra Back press that seems to do nothing).
 *
 * Each entry carries { gameState, trail }: trail = the screens of the entries below it, oldest first. Stepping back
 * (history.go) is asynchronous: until it lands, a newer write waits in `pending.next`.
 */
const RUN = new Set(['loading', 'imageQuiz', 'wordQuiz', 'audioQuiz', 'listenMatchQuiz', 'finished', 'lightning', 'ladder',
  'setPicker', 'letterFix', 'sentenceGap', 'batchComplete', 'wordCheck', 'onboarding', 'flashcards']);
const TRAIL_MAX = 30;
const LAND_MS = 1000; // a step back that never lands (nothing below after all): carry on without it

let pending = null; // { to, path, next, timer } while a step back we asked for is on its way

const entry = () => window.history.state || {};
const trailOf = (st = entry()) => (Array.isArray(st.trail) ? st.trail : []);

/** The screen Back leads to from the current entry (null = out of the app). */
export const screenBelow = () => { const trail = trailOf(); return trail[trail.length - 1] || null; };

function put(to, path, trail) {
  window.history.replaceState({ gameState: to, trail }, '', path);
}

function stepBack(steps, to, path) {
  pending = { to, path, next: null, timer: setTimeout(land, LAND_MS) };
  window.history.go(-steps);
}

function land() {
  const { to, path, next, timer } = pending;
  clearTimeout(timer);
  pending = null;
  if (entry().gameState !== to) put(to, path, trailOf());
  if (next) writeScreen(...next);
}

/** Record a screen change. path = the screen's own URL, undefined for a screen without one (the URL stays). */
export function writeScreen(to, path, direction = 'forward') {
  if (pending) { pending.next = [to, path, direction]; return; }
  const cur = entry();
  const trail = trailOf(cur);
  if (cur.gameState === to) { put(to, path, trail); return; }
  if (direction === 'back' || RUN.has(cur.gameState)) {
    const k = trail.lastIndexOf(to);
    if (k >= 0) stepBack(trail.length - k, to, path);
    else put(to, path, trail);
    return;
  }
  window.history.pushState({ gameState: to, trail: [...trail, cur.gameState].filter(Boolean).slice(-TRAIL_MAX) }, '', path);
}

/** First load: stamp the entry. A reload (or a return from a game page) inside a run opens the home screen, so the run's
 *  entry is stepped over when the home is right below it. */
export function startHistory(to, path) {
  if (pending) return;
  if (screenBelow() === to) stepBack(1, to, path);
  else put(to, window.location.pathname === path ? undefined : path, trailOf());
}

/** Rename the current entry without a history step (a #words link opens the list in place). */
export const renameScreen = (to, path) => put(to, path, trailOf());

/** popstate: true when it is our own step back landing (the app already shows that screen). */
export function ownPop() {
  if (!pending) return false;
  land();
  return true;
}

/** Forget a step back that is still on its way: tests start each page load clean (its timer would rename a later entry). */
export function dropStep() {
  if (pending) clearTimeout(pending.timer);
  pending = null;
}

/** Drop a #quiz/#words hash without a new entry or a hashchange (Back would open the link again). */
export function clearHash() {
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
}

/** A popped entry whose run is over can't be opened again (Forward): step off it. */
export function leaveDeadEntry() {
  const below = screenBelow();
  if (below) stepBack(1, below);
}
