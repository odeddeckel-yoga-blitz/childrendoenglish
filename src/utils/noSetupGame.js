/** @module noSetupGame — a first visit can play one word game without creating a player (engagement review 11-29).
 *
 *  Why: on 11-12..11-27 only 28% of the visitors who saw the player-create screen finished the first quiz (322 saw it,
 *  180 finished creating, 90 finished the quiz). The word games need no player at all, so the landing can offer one
 *  directly. Word Zapper is the deepest game (15.8 level-ups per open).
 *
 *  SHIPPED DARK: NOSETUP_ON is false, so nothing changes for anyone. A tester switches it on per device with
 *  `?nosetup=1` (kept in sessionStorage for that tab). Switching it on for visitors (a kit arm, a read row and beacon
 *  words) is a separate push with its own owner OK. This module adds no beacon: the game page's own g_open / t1 counts apply.
 */
import { STARTER_IDS } from './learningCycle';

export const NOSETUP_ON = false;
const KEY = 'cde_nosetup_preview';

/** True when the no-setup door should show on a first-visit landing. */
export function noSetupOn({ search = typeof location !== 'undefined' ? location.search : '', store } = {}) {
  if (NOSETUP_ON) return true;
  let s = store;
  try { s = s || globalThis.sessionStorage; } catch { s = null; }
  try {
    if (new URLSearchParams(search).get('nosetup') === '1') { try { s?.setItem(KEY, '1'); } catch { /* storage blocked */ } return true; }
    return s?.getItem(KEY) === '1';
  } catch { return false; }
}

/** The game URL: Word Zapper on the ten starter words (easy, picturable), in the page's language. */
export function noSetupHref(lang = 'en') {
  const q = new URLSearchParams({ words: STARTER_IDS.join(',') });
  if (['he', 'es', 'ar'].includes(lang)) q.set('lang', lang);
  return `/games/word-zapper/?${q.toString()}`;
}
