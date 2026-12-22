/**
 * The learning-change visitor arms (src/utils/visitorArm.js, kit infra/arm-bit.js): one independent 50/50 arm per salt
 * (on this branch: 'known', next to the ladder split's own 'ladder').
 * Pins: the reader (0 | 1 | null), sticky per device with the real kit file, ORTHOGONAL salts (two salts on the same device
 * store give independent assignments), resets leave the arms and the device funnels alone, the funnel goes once per step.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  readArm, armFor, treatFor, tagFor, setArmForTests, onceForDevice, sendArmOnce, noteArm, armed, fnKey, ARM_SALTS, FUNNEL_EV,
} from '../utils/visitorArm';
import { readLadderArm } from '../utils/ladderArm';
import { addPlayer, resetPlayerProgress, removePlayer } from '../utils/storage';

const ARM_SRC = readFileSync(resolve(import.meta.dirname, '../../public/arm-bit.js'), 'utf8');
const loadKit = () => { delete window.kitArm; (0, eval)(ARM_SRC); };
const fakeKit = (map, stable = true) => Object.assign((salt) => map[salt] ?? null, { stable: () => stable });
// 'other' stands in for a later salt: the helper must keep any two salts apart, not only the ones shipped today
const SALTS = ['ladder', ...ARM_SALTS, 'other'];

describe('reading a salt\'s arm', () => {
  beforeEach(() => { localStorage.clear(); delete window.kitArm; setArmForTests(); });
  afterEach(() => { delete window.kitArm; setArmForTests(); });

  it('0 | 1 from a stable kit, per salt; null for no kit, a null arm, unstable storage, a bad value or a throwing kit', () => {
    const w = { kitArm: fakeKit({ other: 1, known: 0 }) };
    expect(readArm('other', w)).toBe(1);
    expect(readArm('known', w)).toBe(0);
    expect(readArm('nope', w)).toBeNull();
    expect(readArm('known', {})).toBeNull();
    expect(readArm('known', { kitArm: fakeKit({ known: 1 }, false) })).toBeNull();
    expect(readArm('known', { kitArm: fakeKit({ known: 2 }) })).toBeNull();
    expect(readArm('known', { kitArm: Object.assign(() => { throw new Error('x'); }, { stable: () => true }) })).toBeNull();
  });

  it('read once per load per salt; tests force one salt without touching the others', () => {
    window.kitArm = fakeKit({ other: 1, known: 0 });
    expect(armFor('other')).toBe(1);
    window.kitArm = fakeKit({ other: 0, known: 1 });
    expect(armFor('other')).toBe(1); // cached for this load
    setArmForTests('known', 1);
    expect(treatFor('known')).toBe(true);
    expect(treatFor('other')).toBe(true);
    setArmForTests('other', null);
    expect(treatFor('other')).toBe(false);
    expect(tagFor('other')).toBe('');
    expect(tagFor('other', 0)).toBe('~0');
    expect(armed('known', 'ok')).toBe('ok~1');
  });

  it('the real kit file: each salt stores its own number (kit_arm_<salt>) and keeps it across loads', () => {
    loadKit();
    const first = Object.fromEntries(SALTS.map((s) => [s, readArm(s, window)]));
    for (const s of SALTS) expect(localStorage.getItem('kit_arm_' + s)).toMatch(/^0\.\d+/);
    expect(new Set(SALTS.map((s) => localStorage.getItem('kit_arm_' + s))).size).toBe(SALTS.length);
    loadKit();
    expect(Object.fromEntries(SALTS.map((s) => [s, readArm(s, window)]))).toEqual(first);
    expect(readLadderArm(window)).toBe(first.ladder); // the ladder split's own reader sees the same kit number
  });

  it('orthogonal: on the SAME device store, two salts are independent (fixed numbers)', () => {
    localStorage.setItem('kit_arm_known', '0.1');
    localStorage.setItem('kit_arm_ladder', '0.6');
    loadKit();
    expect([readArm('known', window), readArm('ladder', window), readLadderArm(window)]).toEqual([0, 1, 1]);
    localStorage.setItem('kit_arm_known', '0.9');
    localStorage.setItem('kit_arm_ladder', '0.2');
    loadKit();
    expect([readArm('known', window), readLadderArm(window)]).toEqual([1, 0]);
  });

  it('orthogonal: over 4000 fresh devices every pair of salts fills its 2×2 table evenly (χ² test)', () => {
    const n = 4000;
    const arms = [];
    for (let d = 0; d < n; d++) {
      localStorage.clear();
      loadKit();
      arms.push(SALTS.map((s) => readArm(s, window)));
    }
    for (let a = 0; a < SALTS.length; a++) {
      for (let b = a + 1; b < SALTS.length; b++) {
        const cell = [[0, 0], [0, 0]];
        for (const r of arms) cell[r[a]][r[b]]++;
        const e = n / 4;
        const chi2 = cell.flat().reduce((s, o) => s + ((o - e) ** 2) / e, 0);
        expect(chi2, `${SALTS[a]} × ${SALTS[b]}: ${JSON.stringify(cell)}`).toBeLessThan(30.7); // df 3, p = 0.000001: at 0.001 it failed by chance once in ~330 runs (CI 12-22); linked salts score in the hundreds
      }
    }
  });

  it('the owner device (?internal=1 flag) is uncounted for every salt', () => {
    localStorage.setItem('cde_internal', '1');
    loadKit();
    for (const s of SALTS) expect(readArm(s, window)).toBeNull();
  });

  it('a player reset or delete leaves every arm and every device funnel alone', () => {
    for (const s of SALTS) localStorage.setItem('kit_arm_' + s, '0.75');
    for (const s of ARM_SALTS) localStorage.setItem(fnKey(s), 'ans');
    const id = addPlayer('Kid', '🦊', true);
    resetPlayerProgress(id);
    removePlayer(id);
    for (const s of SALTS) expect(localStorage.getItem('kit_arm_' + s)).toBe('0.75');
    for (const s of ARM_SALTS) expect(localStorage.getItem(fnKey(s))).toBe('ans');
  });
});

describe('the device funnel of a test', () => {
  beforeEach(() => localStorage.clear());

  it('once per device per step, per salt; never for an uncounted device', () => {
    expect(onceForDevice('known', 'ans', { arm: 1 })).toBe(true);
    expect(onceForDevice('known', 'ans', { arm: 1 })).toBe(false);
    expect(onceForDevice('known', 'ret', { arm: 1 })).toBe(true);
    expect(onceForDevice('other', 'ans', { arm: 0 })).toBe(true); // another salt keeps its own list
    expect(onceForDevice('nope', 'ans', { arm: null })).toBe(false);
    expect(localStorage.getItem(fnKey('known'))).toBe('ans,ret');
    expect(localStorage.getItem(fnKey('nope'))).toBeNull();
  });

  it('blocked storage: not counted (a step that cannot be kept would repeat)', () => {
    const store = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
    expect(onceForDevice('known', 'ans', { arm: 1, store })).toBe(false);
  });

  it('sendArmOnce / noteArm: ev @ step~arm, once', () => {
    const sent = [];
    const send = (ev) => sent.push(...ev);
    expect(sendArmOnce('knd', 'known', 'ans', { arm: 0, send })).toEqual({ e: 'knd', i: 'ans~0' });
    expect(sendArmOnce('knd', 'known', 'ans', { arm: 0, send })).toBeNull();
    noteArm('known', 'ret', { arm: 1, send });
    expect(sent).toEqual([{ e: 'knd', i: 'ans~0' }, { e: 'knd', i: 'ret~1' }]);
    expect(Object.keys(FUNNEL_EV).sort()).toEqual([...ARM_SALTS].sort());
  });
});
