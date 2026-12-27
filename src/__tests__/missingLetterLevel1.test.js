// Missing Letter level 1 (review 12-11): the level is a short-vowel EAR test (c_t: a, o or u?), so the word it plays
// must be a clip that is heard with the right vowel. The app clips in /audio/<word>.mp3 were never checked for that;
// Read It!'s /audio/cvc/ set was (whisper hears each clip as itself and never as its one-vowel neighbour), and hen,
// nut and van never passed it. 58% of the kids who saw level 1 never reached level 2 (component clicks 11-07..12-11),
// so the first level is also the gentlest: 3 buttons. Any game whose answer depends on hearing a vowel: same rule.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const SRC = fs.readFileSync(path.join(ROOT, 'public/games/missing-letter/game.js'), 'utf8');
const FAILED_VOWEL_CHECK = ['hen', 'nut', 'van']; // Read It! commit f176a080: never heard with their own vowel

function boot() {
  document.body.innerHTML = '<div id="menu"><button id="startBtn"></button></div><div id="app"></div>';
  const said = [];
  window.cdeSay = (w, fb, src) => said.push({ w, src });
  window.cdeSayDone = (ms, cb) => cb();
  delete window.ML;
  window.CDE_WAY = { topic() {} }; window.CDE_TOPICS = { asked: () => '', chips() {} };   // a run without a topic (topic runs: gameTopics.test.js)
  new Function(SRC)();
  return said;
}

describe('Missing Letter level 1', () => {
  beforeEach(() => { vi.useFakeTimers(); });

  it('every level-1 word has a vowel-checked clip in /audio/cvc/ and none failed that check', () => {
    boot();
    const words = window.ML.LEVELS[0].items.map((it) => it[0]);
    expect(words.length).toBeGreaterThanOrEqual(12);
    expect(words.filter((w) => !fs.existsSync(path.join(ROOT, 'public/audio/cvc', `${w}.mp3`)))).toEqual([]);
    expect(words.filter((w) => FAILED_VOWEL_CHECK.includes(w))).toEqual([]);
  });

  it('level 1 speaks the /audio/cvc/ clip (auto-play, hear-again, after a miss); level 2 the app clip', () => {
    const said = boot();
    document.getElementById('startBtn').click();
    vi.advanceTimersByTime(300);
    const w = window.ML.dbg.item.word;
    document.getElementById('sayBtn').click();
    window.ML.dbg.wrongForTest();
    expect(said.length).toBeGreaterThanOrEqual(3);
    expect(said.every((s) => s.w === w && s.src === `/audio/cvc/${w}.mp3`)).toBe(true);
    said.length = 0;
    window.ML.dbg.startLevel(1);
    vi.advanceTimersByTime(300);
    expect(said.length).toBeGreaterThan(0);
    expect(said.every((s) => s.src === undefined)).toBe(true);
  });

  it('level 1 deals 3 buttons, all vowels, the answer among them', () => {
    boot();
    for (let i = 0; i < 40; i++) {
      for (const r of window.ML.dbg.plan(0)) {
        expect(r.options.length).toBe(3);
        expect(r.options).toContain(r.answer);
        expect(r.options.every((l) => 'aeiou'.includes(l))).toBe(true);
      }
    }
  });
});
