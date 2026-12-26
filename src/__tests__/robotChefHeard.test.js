// Robot Chef orders that begin with "pour" came out as "for" or "or": 53 of the 131 were written down with "pour" by no speech model.
// They, two requests, the word on its tile and two other clips were recorded again by scripts/robot-chef-clips.py, which hears each finished clip six times and keeps it
// when at least five hearings are the whole text, or when only the smallest model misses it. This test wants a result for every clip that begins with "pour", and the exact
// bytes that were heard. Listening again needs the models: `scripts/robot-chef-clips.py --check`.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { parseCsv } from '../../tools/voice-final-check.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..'), G = path.join(ROOT, 'public/games/robot-chef');
const rows = new Map(parseCsv(fs.readFileSync(path.join(ROOT, 'briefs/voice-provenance/robot-chef-heard.csv'), 'utf8')).map((r) => [path.basename(r.file), r]));

describe('Robot Chef: weak first words', () => {
  it('every clip that begins with "pour" was heard right (five of six, or only the smallest model missed it), and is that very file', () => {
    for (const f of ['data.js', 'core.js']) new Function(fs.readFileSync(path.join(G, f), 'utf8'))();
    const clips = window.RC_CORE.jobs().filter((j) => /^pour\b/i.test(j.text) || ['cook a carrot', 'You cannot pour bananas.'].includes(j.text));
    expect(clips.length).toBeGreaterThan(134);
    const bad = clips.filter((j) => {
      const r = rows.get(j.file);
      return !r || r.text !== j.text || !(+r.of === 6 && (+r.right >= 5 || +r.larger_models_right === 4)) || crypto.createHash('sha1').update(fs.readFileSync(path.join(G, 'audio', j.file))).digest('hex') !== r.sha1;
    }).map((j) => j.file);
    expect(bad).toEqual([]);
    expect([...new Set([...rows.values()].map((r) => r.voice.split(' @')[0]))]).toEqual(['en_GB-jenny_dioco-medium']);   // the game has one voice
  });
});
