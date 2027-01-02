// Sound Pairs asks a child to hear one sound: bed or bad? Until 2026-12-26 the two words of 15 of its 38 pairs (and of 5 of the
// 11 pairs for Spanish speakers) were spoken by two different voices, so a child could go by the speaker and never listen to
// the sound. The rule now: both words of a pair are the same voice at the same speed, and that is proven from the provenance
// files, whose checksums must match the clips on disk. The clips are made and heard back by scripts/pairs-audio.py.
// ANY game that asks which of two words was heard: same rule. Its words belong in a test like this one.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { parseCsv } from '../../tools/voice-final-check.mjs';
import { SW_AUDIO_RE } from '../../sw-routes.js';

const ROOT = path.resolve(import.meta.dirname, '../..');
const PROV = path.join(ROOT, 'briefs/voice-provenance');
const SRC = fs.readFileSync(path.join(ROOT, 'public/games/sound-pairs/game.js'), 'utf8');

/** What is recorded about every clip: the baseline, then each batch in its order (ship-10 after ship-9). */
function records() {
  const m = new Map(), ships = fs.readdirSync(PROV).filter((f) => /^ship-\d+\.csv$/.test(f)).sort((a, b) => parseInt(a.slice(5)) - parseInt(b.slice(5)));
  for (const f of ['baseline-2026-11-22.csv', ...ships]) for (const r of parseCsv(fs.readFileSync(path.join(PROV, f), 'utf8'))) m.set(r.file, { ...r, from: f });
  return m;
}
/** Every level any child can get, in every language: [{ id, dir, pairs }] */
function levels() {
  const all = new Map();
  for (const lang of ['en', 'he', 'es']) for (const src of [SRC, SRC.replace("var SP_V2_ON=LANG!=='es';", 'var SP_V2_ON=true;')]) {
    document.body.innerHTML = '<div id="menu"><button id="startBtn"></button></div><div id="app"></div>';
    window.CDE_LANG = lang; delete window.CDE_STRINGS; delete window.CDE_STRINGS_SP_V2;
    new Function(src)();
    for (const l of window.SP_LEVELS) all.set(l.id, l);
  }
  return [...all.values()];
}
const LEVELS = levels(), REC = records();
const PAIRS = LEVELS.flatMap((l) => l.pairs.map((p) => ({ level: l.id, p, files: p.map((w) => `public/audio/${l.dir || 'pairs'}/${w}.mp3`) })));
const sha1 = (f) => crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');

describe('Sound Pairs: the voice never gives the answer away', () => {
  it('looks at every pair of the game, the Spanish-speaker set too', () => {
    expect(LEVELS.map((l) => l.id).sort()).toEqual(['a-u', 'e-a', 'e-i', 'ee-i', 'p-b', 'sh-ch', 'th', 'th-d', 'v-w']);
    expect(PAIRS.length).toBe(39);   // exact (01-02): 44 less the six pairs with a body word or a weapon, plus cheap/chip
  });
  it('both words of a pair are one speaker at one speed', () => {
    const bad = PAIRS.map(({ level, p, files }) => ({ level, p, v: files.map((f) => REC.get(f)?.voice || 'no record') }))
      .filter(({ v }) => v[0] !== v[1] || !/^en_[A-Z]{2}-\S+ @[\d.]+$/.test(v[0])).map(({ level, p, v }) => `${level} ${p.join('/')}: ${v.join(' | ')}`);
    expect(bad).toEqual([]);
  });
  it('every clip is the recorded one, byte for byte', () => {
    const bad = [...new Set(PAIRS.flatMap((x) => x.files))].filter((f) => !fs.existsSync(path.join(ROOT, f)) || sha1(f) !== REC.get(f)?.sha1);
    expect(bad).toEqual([]);
  });
  it('a child who played before gets the new set too: the address carries a version, and the service worker keeps such clips', () => {
    const v = SRC.match(/CLIPS='(\?v=\d+)'/)?.[1];
    expect(v).toBeTruthy();
    expect(SRC).toContain("'/audio/pairs/'+word+'.mp3'+CLIPS");
    expect(SW_AUDIO_RE.test(`https://childrendoenglish.com/audio/pairs/bed.mp3${v}`)).toBe(true);
  });
});
