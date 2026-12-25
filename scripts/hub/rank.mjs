// The order of the games on the hub, worked out at build time from the committed play counts (src/data/cde-stats.json).

import { GAME_HUB, GRADE_GROUPS } from '../../src/data/gameHub.js';
import { groupsOf } from './shell.mjs';

const stat = (snap, id) => ({ opens: 0, lvl: 0, ...(snap?.games?.[id] || {}) });
/** Most opened first; a game nobody could open yet comes last. Ties keep the registry's order. */
export const byPlays = (games, snap) => games.filter((g) => GAME_HUB[g.id]).map((g, i) => ({ g, i, n: stat(snap, g.id).opens }))
  .sort((a, b) => b.n - a.n || a.i - b.i).map((x) => x.g);

/** A game is new for 30 days after its `since` (gameHub.js), counted to the day of the play counts. */
export const isNew = (id, snap) => { const s = GAME_HUB[id]?.since; const now = Date.parse(snap?.generatedAt || ''); return !!s && !(now - Date.parse(s) > 30 * 864e5); };

/** Start here: a new game first (nobody could play it yet), then the most played: six for every grade group and for "All",
 *  as one list. → [{ game, groups }] */
export function startHere(byPlay, n = 6, snap = null) {
  const ranked = [...byPlay.filter((g) => isNew(g.id, snap)), ...byPlay.filter((g) => !isNew(g.id, snap))];
  const top = (list) => new Set(list.slice(0, n).map((g) => g.id));
  const sets = { all: top(ranked), ...Object.fromEntries(GRADE_GROUPS.map(({ key }) => [key, top(ranked.filter((g) => groupsOf(g.id).includes(key)))])) };
  return ranked.map((game) => ({ game, groups: Object.keys(sets).filter((k) => sets[k].has(game.id)) })).filter((x) => x.groups.length);
}

// Game of the day.
//  - No grade chosen: the pick of the daily job (src/data/spotlight.json: least played, judged on real play, kept or swapped).
//  - A grade chosen: there are too few plays per grade to judge a pick, so it is a plain turn list: one game a day, in a fixed
//    order, the same for everybody that day. Games that children leave at once are left out (enough opens, under 0.7 levels
//    per open); a new game counts as fine until it has opens.
export const DAY_MIN_OPENS = 30;
export const DAY_MIN_DEPTH = 0.7;
export const strong = (snap, id) => { const s = stat(snap, id); return s.opens < DAY_MIN_OPENS || s.lvl / s.opens >= DAY_MIN_DEPTH; };
const hash = (s) => { let h = 7; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0; return h ^ (h >>> 15); };
export function dayTurns(games, snap) {
  return Object.fromEntries(GRADE_GROUPS.map(({ key }) => [key, games.filter((g) => GAME_HUB[g.id] && groupsOf(g.id).includes(key) && strong(snap, g.id))
    .map((g) => g.id).sort((a, b) => hash(key + a) - hash(key + b))]));
}
