/**
 * The no-setup door as a visitor arm (salt 'nosetup', src/utils/noSetupGame.js + public/word-mem.js, 12-07).
 * Pins: dark by default (flag off → the arm is never read, nothing is sent, the door stays preview-only), arm 1 = the door
 * and arm 0 / uncounted = no door, the split is sticky per device with the real kit file and orthogonal to the other
 * salts, every beacon goes once per device, and the first answer (app or a page) is shared between the app and
 * word-mem.js so it is counted once.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  NOSETUP_ARM_ON, NOSETUP_SALT, noSetupArm, showNoSetupDoor, noteNoSetupLanding, noteNoSetupTap, noteNoSetupAnswer,
} from '../utils/noSetupGame';
import { readArm, setArmForTests, fnKey, ARM_SALTS, FUNNEL_EV } from '../utils/visitorArm';
import LandingPage from '../components/LandingPage';

const ARM_SRC = readFileSync(resolve(import.meta.dirname, '../../public/arm-bit.js'), 'utf8');
const WM_SRC = readFileSync(resolve(import.meta.dirname, '../../public/word-mem.js'), 'utf8');
const loadKit = () => { delete window.kitArm; (0, eval)(ARM_SRC); };
// the test ended 12-22 (switch off in the shipped file); `on` runs the file as it was during the test
const loadWordMem = (on = true) => { delete window.CDE_WORD; delete window.CDE_WORDMEM; (0, eval)(on ? WM_SRC.replace('var NOSETUP_ARM_ON = false;', 'var NOSETUP_ARM_ON = true;') : WM_SRC); };
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const sink = () => { const sent = []; const send = (ev) => sent.push(...ev); return { sent, send }; };
const ON = { on: true };

describe('no-setup arm: flag off (the rollback state)', () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); setArmForTests(); delete window.kitArm; });
  afterEach(() => { setArmForTests(); delete window.kitArm; });

  it('ended 12-22: the flag is off everywhere, so the arm is not read (no kit_arm_nosetup stored), no door, nothing sent', () => {
    expect(NOSETUP_ARM_ON).toBe(false);
    expect(readFileSync('public/word-mem.js', 'utf8')).toContain('var NOSETUP_ARM_ON = false;');
    const OFF = { on: false };
    loadKit();
    const spy = vi.spyOn(window, 'kitArm');
    const { sent, send } = sink();
    expect(noSetupArm(OFF)).toBeNull();
    expect(showNoSetupDoor({ ...OFF, search: '', store: mem() })).toBe(false);
    expect(noteNoSetupLanding({ ...OFF, send })).toBeNull();
    expect(noteNoSetupTap({ ...OFF, send })).toBeNull();
    localStorage.setItem(fnKey(NOSETUP_SALT), 'land');
    expect(noteNoSetupAnswer('app', { ...OFF, send })).toBeNull();
    expect(sent).toEqual([]);
    expect(spy).not.toHaveBeenCalled();
    expect(localStorage.getItem('kit_arm_nosetup')).toBeNull();
  });

  it('test over: the landing is the same in both arms, with no door and nothing sent for it', () => {
    const props = { lang: 'en', onLanguageStart() {}, onPrivacy() {}, onTerms() {}, onOpenSpotlightWord() {} };
    const beacon = vi.fn(() => true);
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
    for (const arm of [1, 0]) {
      setArmForTests(NOSETUP_SALT, arm);
      const one = render(<LandingPage {...props} />);
      expect(screen.queryByTestId('landing-nosetup')).toBeNull();
      one.unmount();
    }
    expect(beacon.mock.calls.filter(([, b]) => /"nsd"/.test(String(b)))).toEqual([]);
    delete navigator.sendBeacon;
  });

  it('the tester preview (?nosetup=1) still shows the door, and its tap sends nothing', () => {
    sessionStorage.setItem('cde_nosetup_preview', '1');
    const props = { lang: 'en', onLanguageStart() {}, onPrivacy() {}, onTerms() {}, onOpenSpotlightWord() {} };
    render(<LandingPage {...props} />);
    const door = screen.getByTestId('landing-nosetup');
    door.addEventListener('click', (e) => e.preventDefault());
    fireEvent.click(door);
    expect(localStorage.getItem(fnKey(NOSETUP_SALT))).toBeNull();
  });
});

describe('no-setup arm: the split (flag on, injected)', () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); setArmForTests(); delete window.kitArm; });
  afterEach(() => { setArmForTests(); delete window.kitArm; });

  it('arm 1 = door; arm 0, uncounted and a bad value = no door', () => {
    const s = { search: '', store: mem() };
    expect(showNoSetupDoor({ ...ON, arm: 1, ...s })).toBe(true);
    expect(showNoSetupDoor({ ...ON, arm: 0, ...s })).toBe(false);
    expect(showNoSetupDoor({ ...ON, arm: null, ...s })).toBe(false);
    expect(showNoSetupDoor({ ...ON, arm: 2, ...s })).toBe(false);
  });

  it('registered as a visitor-arm salt with its own funnel event', () => {
    expect(ARM_SALTS).toContain('nosetup');
    expect(FUNNEL_EV.nosetup).toBe('nsd');
  });

  it('sticky per device with the real kit file: the same arm on every load, its own stored number', () => {
    loadKit();
    const a = readArm('nosetup', window);
    expect([0, 1]).toContain(a);
    const u = localStorage.getItem('kit_arm_nosetup');
    expect(u).toMatch(/^0\.\d+/);
    expect(u).not.toBe(localStorage.getItem('kit_arm_known'));
    for (let i = 0; i < 5; i++) { loadKit(); expect(readArm('nosetup', window)).toBe(a); }
    expect(localStorage.getItem('kit_arm_nosetup')).toBe(u);
    localStorage.setItem('kit_arm_nosetup', '0.49'); loadKit(); expect(readArm('nosetup', window)).toBe(0);
    localStorage.setItem('kit_arm_nosetup', '0.5'); loadKit(); expect(readArm('nosetup', window)).toBe(1);
    // through the module, once per page load
    setArmForTests();
    expect(noSetupArm(ON)).toBe(1);
    localStorage.setItem('kit_arm_nosetup', '0.1'); loadKit();
    expect(noSetupArm(ON)).toBe(1); // cached for this load: the arm can't change mid-session
  });

  it('crawlers / the owner device are uncounted', () => {
    localStorage.setItem('cde_internal', '1');
    loadKit();
    expect(noSetupArm(ON)).toBeNull();
  });

  it('nsd land once per device in both arms; tap once and only in arm 1', () => {
    for (const arm of [0, 1]) {
      localStorage.clear();
      const { sent, send } = sink();
      expect(noteNoSetupLanding({ ...ON, arm, send })).toEqual({ e: 'nsd', i: `land~${arm}` });
      expect(noteNoSetupLanding({ ...ON, arm, send })).toBeNull();
      noteNoSetupTap({ ...ON, arm, send });
      noteNoSetupTap({ ...ON, arm, send });
      expect(sent).toEqual(arm === 1 ? [{ e: 'nsd', i: 'land~1' }, { e: 'nsd', i: 'tap~1' }] : [{ e: 'nsd', i: 'land~0' }]);
    }
    const { sent, send } = sink();
    localStorage.clear();
    noteNoSetupLanding({ ...ON, arm: null, send });
    expect(sent).toEqual([]);
  });

  it('nsf: only after the landing, once per device, where pinned', () => {
    const { sent, send } = sink();
    expect(noteNoSetupAnswer('app', { ...ON, arm: 0, send })).toBeNull(); // never saw the landing in the test
    noteNoSetupLanding({ ...ON, arm: 0, send });
    expect(noteNoSetupAnswer('nope', { ...ON, arm: 0, send })).toBeNull();
    expect(noteNoSetupAnswer('app', { ...ON, arm: 0, send })).toEqual({ e: 'nsf', i: 'app~0' });
    expect(noteNoSetupAnswer('app', { ...ON, arm: 0, send })).toBeNull();
    expect(sent.map((x) => `${x.e}@${x.i}`)).toEqual(['nsd@land~0', 'nsf@app~0']);
  });
});

describe('no-setup arm: the first answer on a page (public/word-mem.js)', () => {
  let beacons;
  beforeEach(() => {
    localStorage.clear(); setArmForTests();
    beacons = [];
    Object.defineProperty(navigator, 'sendBeacon', { value: (u, b) => { beacons.push(JSON.parse(b)); return true; }, configurable: true });
  });
  afterEach(() => { delete navigator.sendBeacon; delete window.kitArm; window.history.replaceState(null, '', '/'); });

  const nsf = () => beacons.flatMap((b) => b.batch).filter((x) => x.e === 'nsf');

  it('door: Word Zapper after a door tap, once; the app then sends nothing (same ans step)', () => {
    localStorage.setItem('kit_arm_nosetup', '0.75');
    localStorage.setItem(fnKey('nosetup'), 'land,tap');
    loadKit();
    window.history.replaceState(null, '', '/games/word-zapper/');
    loadWordMem();
    window.CDE_WORD('banana', true);
    window.CDE_WORD('apple', false);
    expect(nsf()).toEqual([{ e: 'nsf', i: 'door~1' }]);
    expect(localStorage.getItem(fnKey('nosetup'))).toBe('land,tap,ans');
    const { sent, send } = sink();
    expect(noteNoSetupAnswer('app', { ...ON, arm: 1, send })).toBeNull();
    expect(sent).toEqual([]);
  });

  it('as shipped (test over): a device from the test sends nothing', () => {
    localStorage.setItem('kit_arm_nosetup', '0.75');
    localStorage.setItem(fnKey('nosetup'), 'land,tap');
    loadKit(); loadWordMem(false);
    window.CDE_WORD('banana', true);
    expect(nsf()).toEqual([]);
    expect(localStorage.getItem(fnKey('nosetup'))).toBe('land,tap');
  });

  it('page: any other page (or Word Zapper without a door tap); nothing without the landing or for an uncounted device', () => {
    localStorage.setItem('kit_arm_nosetup', '0.2');
    loadKit();
    window.history.replaceState(null, '', '/games/word-zapper/');
    loadWordMem();
    window.CDE_WORD('banana', true); // no land in the funnel: flag was off / never landed
    expect(nsf()).toEqual([]);
    expect(localStorage.getItem(fnKey('nosetup'))).toBeNull();
    localStorage.setItem(fnKey('nosetup'), 'land');
    window.CDE_WORD('banana', true);
    expect(nsf()).toEqual([{ e: 'nsf', i: 'page~0' }]);
    localStorage.setItem(fnKey('nosetup'), 'land');
    localStorage.setItem('cde_internal', '1');
    window.CDE_WORD('banana', true);
    expect(nsf()).toHaveLength(1);
  });
});
