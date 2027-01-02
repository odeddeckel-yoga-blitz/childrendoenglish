// Spelling Forge, the listen-only levels (review 01-02): on a 360 px phone in Hebrew the loudspeaker button lay over the line
// "התמונה נפתחת כשמחשלים!" in the card, and the meaning was hidden. Level 7 is reached the way a child reaches it: the last
// word of level 6 forged through the pad. Nothing may overlap in the card, nothing may be cut, in every language.
import { test, expect } from '@playwright/test';

const URL = '/games/spelling-forge/index.html';
const hit = (a, b) => !!a && !!b && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;

for (const lang of ['he', 'en', 'es']) for (const [width, height] of [[360, 640], [390, 844]]) {
  test(`level 7 card (${lang}, ${width}x${height}): meaning shown, loudspeaker and meaning clear of the line, nothing cut`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
    await page.setViewportSize({ width, height });
    await page.goto(`${URL}?lang=${lang}`);
    await page.waitForFunction(() => window.SF && document.readyState === 'complete');
    await page.evaluate(() => window.SF.start());
    await page.waitForFunction(() => window.SF.state.word);
    await page.evaluate(() => { const S = window.SF.state; S.level = 6; S.wordIdx = 2; window.SF.dbg.solveForTest(); window.SF.forge(); });
    await page.waitForFunction(() => window.SF.state.level === 7 && window.SF.state.wordIdx === 0 && !window.SF.state.locked, null, { timeout: 10000 });
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      const box = (s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length || getComputedStyle(e).display === 'none') return null; const b = e.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom }; };
      return { myst: document.getElementById('photoCard').classList.contains('myst'), card: box('#photoCard'), say: box('#sayBtn'), gloss: box('#heWord'),
        line: box('#photoMyst small'), icon: box('#photoMyst .ic'), glossText: document.getElementById('heWord').textContent, word: window.SF.state.word.en };
    });
    // every fault at once, so the old code shows all of them
    const bad = [];
    if (!r.myst) bad.push('not a listen-only card');
    for (const part of ['line', 'icon']) {
      if (!r[part]) continue;
      if (hit(r.say, r[part])) bad.push(`loudspeaker over the ${part}`);
      if (hit(r.gloss, r[part])) bad.push(`meaning over the ${part}`);
      if (r[part].top < r.card.top - 1 || r[part].bottom > r.card.bottom + 1) bad.push(`${part} cut by the card`);
    }
    if (hit(r.say, r.gloss)) bad.push('loudspeaker over the meaning');
    if (r.say.bottom > r.card.bottom || r.say.top < r.card.top) bad.push('loudspeaker cut by the card');
    // a meaning written like the word (Spanish: banana, violín, tomate) is hidden in a listen-only round: it would give the letters
    const alike = r.glossText.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').slice(0, 3) === r.word.slice(0, 3);
    if (lang === 'en' || alike ? r.gloss !== null : !r.gloss || !r.glossText) bad.push(lang === 'en' ? 'a meaning line in English' : alike ? `the meaning "${r.glossText}" gives the letters of ${r.word}` : 'no meaning shown');
    expect(bad).toEqual([]);
    expect(errors).toEqual([]);
  });
}
