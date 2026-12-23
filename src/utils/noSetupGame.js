/** @module noSetupGame — a first visit can play one word game without creating a player (engagement review 11-29).
 *
 *  Why: on 11-12..11-27 only 28% of the visitors who saw the player-create screen finished the first quiz (322 saw it,
 *  180 finished creating, 90 finished the quiz). The word games need no player at all, so the landing can offer one
 *  directly. Word Zapper is the deepest game (15.8 level-ups per open).
 *
 *  SHIPPED DARK: NOSETUP_ON is false, so nothing changes for anyone. A tester switches it on per device with
 *  `?nosetup=1` (kept in sessionStorage for that tab). The preview sends no beacon.
 *
 *  The A/B arm (12-07, salt 'nosetup', utils/visitorArm.js; OFF since the owner ended the test, NOSETUP_ARM_ON):
 *    arm 1 = the landing (no player yet on this device) shows the door; arm 0 = no door, main's landing byte for byte;
 *    null  = crawlers, our harness, the owner's ?internal=1 device, blocked storage: no door, never counted.
 *  With NOSETUP_ARM_ON false the arm is never read (no kit_arm_nosetup is stored) and nothing is sent.
 *  Beacons (api/land.js, arm suffix REQUIRED, shapes pinned), all once per device:
 *    nsd @ land~a  a counted device saw the first-visit landing (both arms: the read's denominator)
 *    nsd @ tap~1   it tapped the door (arm 1 only)
 *    nsd @ ret1~a | ret7~a  B1a (12-12): its FIRST return came on the next local day | on day 2-7 (both arms; sent by
 *                  public/land-beacon.js from the `l<a>` flag in cde_ret that watchLandingReturn sets at the landing)
 *    nsf @ <where>~a  its FIRST answered question after that landing (both arms), where =
 *                  app  a quiz answer in the app (useQuizFlow.handleQuizAnswer, ok | no; a skip is not an answer)
 *                  door Word Zapper after a door tap (public/word-mem.js CDE_WORD)
 *                  page any other page or game that records a word result (public/word-mem.js CDE_WORD)
 *  nsf goes only from a device whose funnel (`cde_nosetup_fn`) has `land`, so it is a share of the landing devices.
 *  Read: tools/reads/nosetup-arm-counts.mjs.
 */
import { STARTER_IDS } from './learningCycle';
import { armFor, tagFor, onceForDevice, sendArmOnce, fnKey } from './visitorArm';
import { sendLearnBatch } from './learnBeacon';

export const NOSETUP_ON = false;
/** The visitor-arm test. Ran 12-11..12-22, ended early by the owner (A2624): 2 taps from 69 devices, first answers 27/69 with the door
 *  and 24/62 without. false = the arm is not read, no door (a tester's ?nosetup=1 still shows it), nothing is sent. */
export const NOSETUP_ARM_ON = false;
export const NOSETUP_SALT = 'nosetup';
export const NOSETUP_FUNNEL_EV = 'nsd';
export const NOSETUP_FIRST_EV = 'nsf';
export const NOSETUP_WHERE = ['app', 'door', 'page'];
const KEY = 'cde_nosetup_preview';

/** True when the ?nosetup=1 preview is on for this tab (or the whole feature, NOSETUP_ON). */
export function noSetupOn({ search = typeof location !== 'undefined' ? location.search : '', store } = {}) {
  if (NOSETUP_ON) return true;
  let s = store;
  try { s = s || globalThis.sessionStorage; } catch { s = null; }
  try {
    if (new URLSearchParams(search).get('nosetup') === '1') { try { s?.setItem(KEY, '1'); } catch { /* storage blocked */ } return true; }
    return s?.getItem(KEY) === '1';
  } catch { return false; }
}

/** This device's counted arm in the no-setup test: 0 | 1, or null (test off, or an uncounted device). Off → not read. */
export function noSetupArm({ on = NOSETUP_ARM_ON, arm } = {}) {
  if (!on) return null;
  const a = arm === undefined ? armFor(NOSETUP_SALT) : arm;
  return a === 0 || a === 1 ? a : null;
}

/** True when the first-visit landing shows the door: the tester preview, or arm 1 of the running test. */
export function showNoSetupDoor({ on = NOSETUP_ARM_ON, arm, search, store } = {}) {
  if (noSetupOn(search === undefined ? { store } : { search, store })) return true;
  return noSetupArm({ on, arm }) === 1;
}

/** nsd @ land~a, once per device: the landing was shown to a counted device (both arms). */
export function noteNoSetupLanding({ on = NOSETUP_ARM_ON, arm, send = sendLearnBatch, store, now } = {}) {
  const a = noSetupArm({ on, arm });
  if (a === null) return null;
  const x = sendArmOnce(NOSETUP_FUNNEL_EV, NOSETUP_SALT, 'land', { arm: a, send, store });
  if (x) watchLandingReturn(a, { store, now });
  return x;
}

export const RET_KEY = 'cde_ret';
const ymdLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** B1a (12-12): flag this landing device (`l<arm>` in cde_ret, a flag only: no date, no id) so public/land-beacon.js sends
 *  nsd @ ret1~a | ret7~a on its FIRST later day. Set only when today's vis bucket was already taken (cde_seen = today): then
 *  the next new day's gap since cde_seen is the gap since this landing. Devices that landed before 12-12 have no flag and
 *  are never counted. Returns true when the flag was stored. */
export function watchLandingReturn(arm, { store, now = new Date() } = {}) {
  if (arm !== 0 && arm !== 1) return false;
  try {
    const s = store || globalThis.localStorage;
    if (!s || s.getItem('cde_seen') !== ymdLocal(now)) return false;
    const have = (s.getItem(RET_KEY) || '').split(',').filter((f) => f && f !== 'l0' && f !== 'l1');
    const next = [...have, `l${arm}`].join(',');
    s.setItem(RET_KEY, next);
    return s.getItem(RET_KEY) === next;
  } catch {
    return false;
  }
}

/** nsd @ tap~1, once per device: the door was tapped (arm 1 only; a preview tap sends nothing). */
export function noteNoSetupTap({ on = NOSETUP_ARM_ON, arm, send = sendLearnBatch, store } = {}) {
  const a = noSetupArm({ on, arm });
  if (a !== 1) return null;
  return sendArmOnce(NOSETUP_FUNNEL_EV, NOSETUP_SALT, 'tap', { arm: a, send, store });
}

const funnelHas = (step, store) => {
  try {
    const s = store || globalThis.localStorage;
    return (s?.getItem(fnKey(NOSETUP_SALT)) || '').split(',').includes(step);
  } catch { return false; }
};

/** nsf @ <where>~a, once per device, only for a device that saw the landing in the test (its funnel has `land`).
 *  The pages outside the app do the same in public/word-mem.js (same funnel key, same `ans` step). */
export function noteNoSetupAnswer(where, { on = NOSETUP_ARM_ON, arm, send = sendLearnBatch, store } = {}) {
  if (!NOSETUP_WHERE.includes(where)) return null;
  const a = noSetupArm({ on, arm });
  if (a === null || !funnelHas('land', store)) return null;
  if (!onceForDevice(NOSETUP_SALT, 'ans', { arm: a, store })) return null;
  const x = { e: NOSETUP_FIRST_EV, i: where + tagFor(NOSETUP_SALT, a) };
  send([x]);
  return x;
}

/** The game URL: Word Zapper on the ten starter words (easy, picturable), in the page's language. */
export function noSetupHref(lang = 'en') {
  const q = new URLSearchParams({ words: STARTER_IDS.join(',') });
  if (['he', 'es', 'ar'].includes(lang)) q.set('lang', lang);
  return `/games/word-zapper/?${q.toString()}`;
}
