import { test, expect } from '@playwright/test';

// A device whose sound output hangs (src/__tests__/stuckSoundShared.test.js has the rules): in the games where a word is only heard it
// is written, or its picture shown. Here in a real browser on a small phone: it can be seen, and it pushes no answer off the screen.
test.use({ viewport: { width: 360, height: 640 } });
// every clip loads, says it plays, and stands still
const hang = () => {
  const M = HTMLMediaElement.prototype, on = new WeakSet();
  for (const [k, get] of [['currentTime', () => 0], ['ended', () => false], ['paused', (e) => !on.has(e)], ['readyState', () => 4]]) Object.defineProperty(M, k, { configurable: true, get() { return get(this); }, set() {} });
  M.play = function () { on.add(this); return Promise.resolve(); }; M.pause = function () { on.delete(this); };
};
const GAMES = [   // [game, what can be seen now, the answers, address]
  ['sound-pairs', '#written', '#app .opt', ''], ['read-it', '#written', '#app .opt', ''], ['picture-bingo', '#sayBtn span[lang="en"]', '#grid .sq', ''],
  ['shopping-list', '.hud-label[lang="en"]', '.shelf .opt', ''], ['letter-twins', '.pic:not([hidden])', '.opts .opt', '&track=sounds'],
];
for (const [id, seen, answers, q] of GAMES) {
  test(`${id}: a word that cannot be heard can be seen, and every answer is still on the screen`, async ({ page }, info) => {
    test.skip(info.project.name !== 'chromium', 'one browser is enough');
    await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
    await page.addInitScript(hang);
    await page.goto(`/games/${id}/index.html?lang=he${q}`);
    await page.click('#startBtn');
    if (id === 'sound-pairs') await page.click('#teachGo');
    if (id === 'read-it') for (let i = 0; i < 4; i++) {   // four words to read come first
      const w = await page.locator('#readWord').textContent(); await page.click(`.opt[data-word="${w}"]`); await expect(page.locator('#readWord')).not.toHaveText(w).catch(() => {});
    }
    await expect(page.locator(seen).first()).toBeInViewport({ ratio: 1, timeout: 8000 });
    expect(await page.locator(answers).evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().bottom)).filter((b) => b > innerHeight))).toEqual([]);
  });
}
