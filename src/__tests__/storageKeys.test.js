import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { deletedByDeleteAll } from '../utils/storage';

// Every key the site saves in the browser, and where /privacy/ covers it (review 12-22: three comparison numbers were stored,
// not named on the page and not removed by Delete All, and nothing noticed). A new setItem fails here until it is listed with
// its group, and a group must have its words on the English privacy page (he / es mirror it, i18n tests).
const GROUPS = {
  names: /player names/i,                 // player records
  progress: /learning progress/i,         // scores, words, streaks, badges, game bests, words waiting to be saved
  settings: /settings \(/i,               // sound, dark mode, slow audio, language, a closed banner, a pinned unit
  visit: /last visit/i,                   // last visit and its coarse range
  tab: /tab|session/i,                    // where the visit came from, which games were opened
  games: /grade you choose[\s\S]*games played on this device/i, // the hub: chosen grade, games with their last time
  compare: /random number/i,              // which of two versions this browser sees, and that it was counted once
};
const KEYS = {
  'childrendoenglish-players': 'names', 'childrendoenglish-player-': 'progress', 'childrendoenglish-stats': 'progress',
  'childrendoenglish-word-inbox': 'progress', 'childrendoenglish-spelling-forge': 'progress', cde_arcade: 'progress',
  cde_l1h_pending: 'progress', cde_played: 'games', cde_b1review: 'progress',
  cde_bs_best: 'progress', cde_fe_best: 'progress', cde_oo_best: 'progress', cde_op_best: 'progress', cde_sb_best: 'progress',
  cde_ss_best: 'progress', cde_sp_best: 'progress', cde_t6: 'progress', cde_tf_best: 'progress', cde_wm_best: 'progress',
  cde_ww: 'progress', // Word World: level, wish and the child's own world (which things it kept); no text a child typed
  cde_tm: 'progress', // Treasure Map: level, map, finished levels and the found treasures; no text a child typed
  'childrendoenglish-dark': 'settings', 'childrendoenglish-sound': 'settings', 'childrendoenglish-install-dismissed': 'settings',
  cde_lang: 'settings', cde_grade: 'games', cde_slow: 'settings', cde_chant_slow: 'settings', cde_pb_class: 'settings', cde_class_unit: 'settings',
  'cde-lang-suggest-done': 'settings', 'cde-menu-more': 'settings', cde_internal: 'settings', cde_nosetup_preview: 'settings',
  'childrendoenglish-last-active': 'visit', cde_seen: 'visit', cde_ret: 'visit', 'cde-hn-gday': 'visit',
  cde_visit_games: 'tab', cde_pupil: 'tab', cde_src: 'tab', cde_acts: 'tab', cde_last: 'tab', 'cde-m1': 'tab', 'cde-chunk-reload': 'tab', 'cde-battle-v1': 'tab',
  'cde-hn-sent': 'tab', 'cde-hn-games': 'progress', 'cde-wkn': 'compare', cde_ladder_fn: 'compare', cde_nosetup_fn: 'compare', 'cde_*_fn': 'compare', 'kit_arm_*': 'compare',
};
// setItem calls whose key is built or passed in: file → the key(s) it writes.
const BUILT = {
  'public/arm-bit.js': ['kit_arm_*'], 'src/utils/visitorArm.js': ['cde_*_fn'],
  'public/component-clicks.js': ['cde_internal'],
  'public/reading.js': ['cde_slow', 'cde_t6'], // data-keep="t6" on the Tnufa pages → cde_t6
};

const files = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  if (statSync(p).isDirectory()) return /__tests__|images|audio|node_modules/.test(n) ? [] : files(p);
  return /\.(jsx?|mjs|html)$/.test(n) ? [p] : [];
});

/** [{ file, keys }] for every setItem in one file's source; keys = [] when the key can't be read from the source. */
export function writes(file, src) {
  const consts = Object.fromEntries([...src.matchAll(/\b([A-Z][A-Z0-9_]*)\s*=\s*['"`]([\w*-]+)['"`]/g)].map((m) => [m[1], m[2]]));
  const imported = { PLAYER_PREFIX: 'childrendoenglish-player-' };
  return [...src.matchAll(/setItem\??\.?\(\s*([^,]+?)\s*,/g)].map(([, arg]) => {
    const lit = /^['"`]([\w*-]+)['"`]$/.exec(arg);
    const name = /^([A-Z][A-Z0-9_]*)(\s*\+.*)?$/.exec(arg);
    const key = lit ? lit[1] : name ? consts[name[1]] || imported[name[1]] : null;
    return { file, arg, keys: key ? [key] : BUILT[file] || [] };
  });
}

const all = [...files('src'), ...files('public')].flatMap((f) => writes(f, readFileSync(f, 'utf8')));

describe('what the site saves in the browser', () => {
  it('finds the saves (a changed coding style must not empty this test)', () => {
    expect(all.length).toBeGreaterThan(45);
  });

  it('every saved key is listed here with its privacy group', () => {
    const missing = all.flatMap((w) => (w.keys.length ? w.keys.filter((k) => !KEYS[k]) : ['?']).map((k) => `${w.file}: ${w.arg} → ${k}`));
    expect(missing).toEqual([]);
  });

  it('every listed key is still saved somewhere, and every group is on the privacy page', () => {
    const saved = new Set(all.flatMap((w) => w.keys));
    expect(Object.keys(KEYS).filter((k) => !saved.has(k))).toEqual([]);
    const page = readFileSync('src/utils/i18n.js', 'utf8').split('\n').filter((l) => /^\s*privacy\w*:/.test(l)).join(' ');
    expect(Object.entries(GROUPS).filter(([, re]) => !re.test(page)).map(([g]) => g)).toEqual([]);
  });

  it('Delete All removes every key but the two the page says stay', () => {
    expect(Object.keys(KEYS).filter((k) => !deletedByDeleteAll(k))).toEqual(['cde_internal', 'kit_arm_*']);
    expect(deletedByDeleteAll('another-site-key')).toBe(false);
  });

  it('a new, unlisted save is caught', () => {
    const w = writes('src/new.js', "localStorage.setItem('cde_new_thing', '1'); s.setItem(k, v);");
    expect(w.map((x) => x.keys)).toEqual([['cde_new_thing'], []]);
    expect(KEYS.cde_new_thing).toBeUndefined();
  });
});
