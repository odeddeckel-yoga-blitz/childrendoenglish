// B7 (12-19, A2023): hear and spell rounds on unit pages ran through every word of the unit (35-99 words), so only
// about half of the hear rounds and 1 of 25 spell rounds reached the end. Every round is now capped at 10 words.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

const SRC = fs.readFileSync(path.resolve(import.meta.dirname, '../../public/unit-practice.js'), 'utf8');
const ITEMS = Array.from({ length: 35 }, (_, i) => ({ en: 'word' + i, he: 'מילה' + i, ex: 'This is word' + i + '.', audio: '/audio/w' + i + '.mp3', opts: ['מילה' + i, 'א', 'ב', 'ג'], ans: 0 }));

function mount() {
  document.body.innerHTML = `
    <button class="mode" data-mode="hear"></button><button class="mode" data-mode="spell"></button><button class="mode" data-mode="dict"></button>
    <div id="practice"></div><p id="practice-live"></p><button data-copy-list>copy</button>
    <script type="application/json" id="unit-data">${JSON.stringify(ITEMS)}</script>`;
  window.Audio = vi.fn(function () { return { play: () => Promise.resolve(), pause() {} }; });
  navigator.sendBeacon = vi.fn(() => true);
  new Function(SRC)();
}
const progress = () => document.querySelector('#practice .progress').textContent.replace(/\s/g, '');

describe('unit-practice round length', () => {
  beforeEach(() => mount());
  for (const mode of ['hear', 'spell', 'dict']) {
    it(`${mode}: a round is 10 words even when the unit has 35`, () => {
      document.querySelector(`[data-mode="${mode}"]`).click();
      expect(progress()).toBe('1/10');
    });
  }
});
