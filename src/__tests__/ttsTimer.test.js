// The 3 s wait for voices must not read `window` when it ends: a test page can be gone by then, and GitHub's run failed on
// "window is not defined" with every test green (12-22, PR 57).
import { it, expect, vi } from 'vitest';
import { initTTS } from '../utils/sound';

it('the wait for voices ends without the window', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('speechSynthesis', { cancel: () => {}, getVoices: () => [] });
  const done = initTTS();
  const w = globalThis.window;
  try { vi.stubGlobal('window', undefined); expect(() => vi.advanceTimersByTime(3000)).not.toThrow(); }
  finally { vi.stubGlobal('window', w); vi.useRealTimers(); }
  await expect(done).resolves.toBe(false);
  vi.unstubAllGlobals();
});
