// The visitor-arm splits by device in e2e: the ladder-next split (src/utils/ladderArm.js, salt 'ladder'), the
// known-on-two-days split and the miss help split (src/utils/visitorArm.js, salts 'known' / 'misshelp'), kit
// infra/arm-bit.js.
// Playwright runs with navigator.webdriver = true, so the kit gives every test page arm null = CONTROL (main's
// behaviour) for every salt. A spec written for a TREATMENT forces it here; there is no query-string override in the app.

/** Force arms on every page of the test: a kitArm stub defined before the page scripts (the kit file's own guard,
 *  `if (window.kitArm) return`, keeps it). arms = { salt: 0 | 1 | null }; a salt not named is null (control). Calls
 *  add up in order (a later call merges over an earlier one), so a beforeEach can force the ladder and a test an arm. */
export async function forceArms(page, arms) {
  await page.addInitScript((m) => {
    const all = Object.assign({}, window.__forcedArms || {}, m);
    window.__forcedArms = all;
    const kit = (salt) => (salt in all ? all[salt] : null);
    kit.stable = () => true;
    Object.defineProperty(window, 'kitArm', { value: kit, writable: true, configurable: true });
  }, arms);
}

/** TEST-ONLY: turn a dark visitor-arm test ON for every page of the test (salts = ['misshelp', ...]). The app reads
 *  window.__cdeArmOn[salt] only under the Vite dev server (import.meta.env.DEV, src/utils/l1Hint.js missHelpOn); a
 *  production build drops that code, so this can't turn a test on for a visitor. Without it the shipped flag decides
 *  (MISSHELP_ARM_ON false = dark: the arm is not read, no card, nothing of the split sent). */
export async function armOn(page, salts) {
  await page.addInitScript((list) => {
    window.__cdeArmOn = Object.assign({}, window.__cdeArmOn || {}, Object.fromEntries(list.map((s) => [s, true])));
  }, salts);
}

/** Force this device's ladder arm on every page of the test (arm 0 | 1 | null); every other salt stays null. */
export const forceLadderArm = (page, arm) => forceArms(page, { ladder: arm });

/** The real kit path, as a visitor's browser runs it: navigator.webdriver false, and the stored number in
 *  localStorage `kit_arm_<salt>` (< 0.5 → arm 0, ≥ 0.5 → arm 1). Beacons fire then, so the caller routes /api/**.
 *  units = { salt: u }; every other known salt is seeded 0.25 (a counted CONTROL device), so a test never draws a random
 *  arm for a split it isn't about. */
export const ALL_SALTS = ['ladder', 'known', 'misshelp', 'nosetup'];
export async function realArms(page, units) {
  const m0 = Object.fromEntries(ALL_SALTS.map((s) => [s, 0.25]));
  await page.addInitScript((m) => {
    Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false, configurable: true });
    try {
      for (const [salt, v] of Object.entries(m)) if (localStorage.getItem('kit_arm_' + salt) === null) localStorage.setItem('kit_arm_' + salt, String(v));
    } catch { /* storage off */ }
  }, { ...m0, ...units });
}

/** The real kit for the ladder split (e2e/ladder-arm.spec.js); the other splits are seeded as counted controls. */
export const realLadderArm = (page, u) => realArms(page, { ladder: u });
