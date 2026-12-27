// Two word clips were on the site although no speech model wrote down their word: the record said so ("failed-every-voice"), and nobody
// acted on it. A clip in briefs/voice-provenance/heard.csv was recorded again and heard six times (three models, two windows each,
// scripts/clip-rerecord.py); at least five hearings must equal its own text, and the bytes on disk must be the ones that were heard.
// The listening itself needs the models: `scripts/clip-rerecord.py --check` does it on a developer's machine.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { parseCsv } from '../../tools/voice-final-check.mjs';
import { CLIP_V, clipFile } from '../data/clipVersions.js';

const ROOT = path.resolve(import.meta.dirname, '../..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const PROV = 'briefs/voice-provenance';
const heard = parseCsv(read(`${PROV}/heard.csv`));
const last = new Map();
for (const f of fs.readdirSync(path.join(ROOT, PROV)).filter((x) => /^ship-\d+\.csv$/.test(x)).sort((a, b) => parseInt(a.slice(5)) - parseInt(b.slice(5)))) for (const r of parseCsv(read(`${PROV}/${f}`))) last.set(r.file, r);
const sha1 = (f) => crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');

describe('clips that were recorded again are heard as their own word', () => {
  it('at least five of six hearings, for the exact file on disk', () => {
    expect(heard.length).toBeGreaterThanOrEqual(2);
    expect(heard.map((r) => r.file)).toEqual(expect.arrayContaining(['public/audio/socks.mp3', 'public/audio/cvc/sock.mp3']));
    expect(heard.filter((r) => !(+r.right >= 5 && +r.of === 6 && r.sha1 === sha1(r.file) && last.get(r.file)?.sha1 === r.sha1)).map((r) => r.file)).toEqual([]);
  });
  it('every place that plays one asks for the new address', () => {
    // sentences are played from built pages only: scripts/sentence-audio.mjs takes its address from the same list
    for (const r of heard) { const name = r.file.replace(/^public\/audio\/|\.mp3$/g, ''); expect(CLIP_V[name], name).toBeGreaterThanOrEqual(2); expect(clipFile(name)).toBe(`${name}.mp3?v=${CLIP_V[name]}`); }
    expect(clipFile('dog')).toBe('dog.mp3');
    const list = (f) => new Function(`return ${read(f).match(/CLIP_V ?= ?(\{[^}]*\})/)[1]}`)();
    const words = Object.fromEntries(Object.entries(CLIP_V).filter(([k]) => !k.includes('/'))), cvc = Object.fromEntries(Object.entries(CLIP_V).filter(([k]) => k.startsWith('cvc/')).map(([k, v]) => [k.slice(4), v]));
    expect(list('public/games/word-audio.js')).toEqual(words);
    expect(list('public/games/letter-twins/game.js')).toEqual(words);
    for (const f of ['public/hub.js', 'public/games/three-blue-cats/game.js']) expect(list(f), f).toEqual(words);
    expect(list('public/games/read-it/game.js')).toEqual(cvc);
    const missing = read('public/games/missing-letter/game.js');
    for (const w of Object.keys(cvc)) expect(missing, `Missing Letter plays /audio/cvc/ too and has no list: ${w}`).not.toMatch(new RegExp(`'${w}'`));
    // nothing builds an address by hand any more
    const by = [];
    for (const f of ['src/utils/sound.js', ...fs.readdirSync(path.join(ROOT, 'scripts')).filter((x) => /\.(mjs|js)$/.test(x)).map((x) => `scripts/${x}`)]) for (const l of read(f).split('\n')) if (/['"`]\/audio\/\$\{[^`]*\}\.mp3/.test(l) && !/build-age-feelings|new Error/.test(f + l)) by.push(`${f}: ${l.trim().slice(0, 100)}`);
    expect(by).toEqual([]);
  });
  it('the game and the app really ask for it', () => {
    const asked = [];
    window.Audio = class { constructor(s) { if (s) asked.push(s); } play() { return Promise.resolve(); } pause() {} addEventListener() {} };
    new Function(read('public/games/word-audio.js'))();
    window.cdeSay('socks'); window.cdeSay('dog'); window.cdePreload(['socks']);
    expect(asked).toEqual(['/audio/socks.mp3?v=2', '/audio/dog.mp3', '/audio/socks.mp3?v=2']);
  });
});
