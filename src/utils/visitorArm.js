/** @module visitorArm — one independent 50/50 visitor arm per learning change (owner 11-27: the learning changes ship
 *  behind their own arm and are read SEPARATELY). The same contract as the ladder split (utils/ladderArm.js), for any salt.
 *
 *  The arm comes from the kit's visitor arm (public/arm-bit.js = kit infra/arm-bit.js, loaded by index.html before the app):
 *  window.kitArm(salt) → 0 | 1 | null. The kit keeps ONE random number per salt in localStorage `kit_arm_<salt>`, so:
 *    - the arm is sticky per device (nothing in storage.js touches kit_arm_*; a player reset / delete leaves it), and
 *    - two salts are ORTHOGONAL: each has its own number, so a device's arm in one test says nothing about another
 *      (src/__tests__/visitorArm.test.js pins both with the real kit file, against the ladder split's salt too).
 *
 *    arm 1 = TREATMENT (the change), arm 0 = CONTROL (today's behaviour),
 *    null  = crawlers / our harness (navigator.webdriver), the owner's ?internal=1 device, no kit script, or blocked storage
 *            (kitArm.stable false): CONTROL behaviour, and never counted.
 *
 *  The tests on this helper (salt → what arm 1 gets; the switch points read treatFor(salt) or take it injected):
 *    known     known = first-try right on two different days, wpV 2   (spaced-repetition, storage.loadStats)
 *    misshelp  after a miss, a card with the right answer's picture + word; the he/es gloss moves into it (MissHelp.jsx,
 *              utils/l1Hint.js)
 *    nosetup   the first-visit landing's door to one word game, no player (utils/noSetupGame.js; dark: NOSETUP_ARM_ON)
 *  (The ladder-next split keeps its own module, utils/ladderArm.js, salt 'ladder'.)
 *
 *  Beacon (kit land-beacon.md, arm-bit header): nothing new is sent about the device. A counted arm is appended as `~0` / `~1`
 *  to the items of the tallies its own read needs; api/land.js accepts the suffix per event (ARM_EVS). Each test has a
 *  device funnel event (sendArmOnce): <ev> @ <step>~a, at most once per device per step; the steps reached are kept on
 *  the device in `cde_<salt>_fn` (a list of step names, nothing else). Reads: tools/reads/known-arm-counts.mjs,
 *  tools/reads/misshelp-arm-counts.mjs.
 */
import { sendLearnBatch } from './learnBeacon';

export const ARM_SALTS = ['known', 'misshelp', 'nosetup'];
/** Each test's device-funnel event (api/land.js ARM_EVS + EV_ITEM pin its steps). */
export const FUNNEL_EV = { known: 'knd', misshelp: 'mhd', nosetup: 'nsd' };

const forced = new Map(); // tests only (setArmForTests); a salt missing here reads the kit
const cached = new Map();

/** This device's counted arm for `salt` from the kit: 0 | 1, or null (don't test: control behaviour, not counted). */
export function readArm(salt, w = typeof window !== 'undefined' ? window : undefined) {
  try {
    const kit = w?.kitArm;
    if (typeof kit !== 'function') return null;
    const a = kit(salt);
    if (a !== 0 && a !== 1) return null;
    if (typeof kit.stable === 'function' && !kit.stable(salt)) return null;
    return a;
  } catch {
    return null;
  }
}

/** The arm for this page load (read once per salt, so it can't change mid-session). */
export function armFor(salt) {
  if (forced.has(salt)) return forced.get(salt);
  if (!cached.has(salt)) cached.set(salt, readArm(salt));
  return cached.get(salt);
}

/** True only for the treatment arm of `salt`. */
export const treatFor = (salt, arm = armFor(salt)) => arm === 1;

/** The beacon suffix for a counted arm ('~0' | '~1'), '' when the device isn't counted. */
export const tagFor = (salt, arm = armFor(salt)) => (arm === 0 || arm === 1 ? `~${arm}` : '');

/** Unit / component tests: force a salt's arm (0 | 1 | null); undefined goes back to reading the kit. No salt = reset all. */
export function setArmForTests(salt, arm) {
  if (salt === undefined) { forced.clear(); cached.clear(); return; }
  if (arm === undefined) forced.delete(salt); else forced.set(salt, arm);
  cached.delete(salt);
}

export const fnKey = (salt) => `cde_${salt}_fn`;

/** True the first time this device reaches `step` of `salt`'s funnel (and notes it); false after that, for an
 *  uncounted device, or when storage is blocked (a funnel step that can't be kept is not counted). */
export function onceForDevice(salt, step, { arm = armFor(salt), store } = {}) {
  if (arm !== 0 && arm !== 1) return false;
  let s;
  try { s = store || globalThis.localStorage; } catch { return false; }
  if (!s) return false;
  try {
    const key = fnKey(salt);
    const have = (s.getItem(key) || '').split(',').filter(Boolean);
    if (have.includes(step)) return false;
    s.setItem(key, [...have, step].join(','));
    return s.getItem(key) === [...have, step].join(',');
  } catch {
    return false;
  }
}

/** The device-funnel tally of a test: `ev @ step~a`, once per device per step. Returns the event sent, or null. */
export function sendArmOnce(ev, salt, step, { arm = armFor(salt), send = sendLearnBatch, store } = {}) {
  if (!onceForDevice(salt, step, { arm, store })) return null;
  const x = { e: ev, i: step + tagFor(salt, arm) };
  send([x]);
  return x;
}

/** The device-funnel step of a test by its salt (FUNNEL_EV): noteArm('known', 'ans') → knd @ ans~a once per device. */
export const noteArm = (salt, step, opts) => sendArmOnce(FUNNEL_EV[salt], salt, step, opts);

/** An item with this device's arm for `salt` appended (plain for an uncounted device). */
export const armed = (salt, item, arm = armFor(salt)) => item + tagFor(salt, arm);
