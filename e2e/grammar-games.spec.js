/* global GR */
// Grammar pilot games (public/games/grammar-engine.js + each game's items.js; held until they ship). One spec, run for
// all three wave-1 games: clips and pictures exist, oracle rules over thousands of dealt levels (presolved / one-answer levels /
// answer position), no giveaway before the tap (look-alike options, no early clip in a gap round), the miss flow, a full
// run to the end card with zero errors, phone fit + tap size, language leak, contrast and speech sync.
// The item banks' grammar itself (one right answer per item) is the ambiguity gate: src/__tests__/grammarItems.test.js.
import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { instrumentSpeech, checkSpeech } from './lib/speech-sync.mjs';
import { cold } from './lib/cold-net.mjs';
import { chiOk, fitProblems, leak, contrastProblems, visiblePrimaries } from './lib/game-checks.mjs';
import { grammarSentences, GRAMMAR_GAMES } from '../scripts/grammar-sentences.mjs';

const PUB = path.resolve('public');

async function open(page, game, q = '') {
  const land = [];
  page.on('request', (r) => { if (r.url().includes('/api/land')) land.push(r.url()); });
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await page.goto(`/games/${game}/index.html${q}`);
  await page.waitForFunction(() => window.GR && window.CDE_STRINGS && window.cdeSay);
  return land;
}
const ready = (page) => page.waitForFunction(() => GR.dbg.round && !GR.S.answered && document.querySelectorAll('#app .opts .opt').length >= 2, null, { timeout: 10000 });

test('clips: every sentence any grammar game says has its Piper clip', () => {
  const missing = grammarSentences(PUB).filter((s) => !fs.existsSync(path.join(PUB, 'games', s.game, 'audio', s.slug + '.mp3')));
  expect(missing.map((s) => `${s.game}: ${s.text}`)).toEqual([]);
});

for (const game of GRAMMAR_GAMES) {
  test.describe(game, () => {
    test('pictures: every picture an item shows exists', async ({ page }) => {
      await open(page, game);
      const srcs = await page.evaluate(() => GR.LEVELS.flatMap((L) => L.items.map((it) => it.img || (it.pic ? '/images/' + it.pic + '.webp' : null))).filter(Boolean));
      const bad = [...new Set(srcs)].filter((s) => !fs.existsSync(path.join(PUB, s)));
      expect(bad).toEqual([]);
    });

    test('oracle: over 2,000 dealt levels — 6 rounds, no sentence twice, never one answer, answer anywhere', async ({ page }) => {
      await open(page, game);
      const res = await page.evaluate(() => {
        const out = [];
        GR.LEVELS.forEach((L, li) => {
          const probs = [], pos = {};
          for (let k = 0; k < 700; k++) {
            const p = GR.dbg.plan(li);
            if (p.length !== Math.min(GR.ROUNDS, L.items.length)) probs.push('rounds ' + p.length);
            if (new Set(p.map((r) => r.it.s + r.it.a)).size !== p.length) probs.push('a sentence twice');
            if (new Set(p.map((r) => String(r.it.a).toLowerCase())).size < 2 && L.mode !== 'find') probs.push('one answer for the whole level');
            for (const r of p) {
              if (!r.opts.includes(r.it.a)) probs.push('answer not offered: ' + r.it.s);
              if (new Set(r.opts).size !== r.opts.length) probs.push('duplicate option');
              if (L.mode !== 'find') (pos[r.opts.length] = pos[r.opts.length] || []).push(r.opts.indexOf(r.it.a));
            }
          }
          out.push({ li, mode: L.mode, probs: [...new Set(probs)], pos });
        });
        return out;
      });
      for (const r of res) {
        expect(r.probs, `level ${r.li + 1}`).toEqual([]);
        // answer position uniform, per option count (Where Is It? level 1: a box offers 2 scenes, the rest 3)
        for (const [n, p] of Object.entries(r.pos)) {
          if (p.length < 200) continue;
          const c = chiOk(p, +n);
          expect(c.ok, `level ${r.li + 1} (${n} options) answer places ${c.counts}`).toBe(true);
        }
      }
    });

    test('no giveaway before the tap: nothing marked, options look alike, a gap round says nothing', async ({ page }) => {
      const clips = [];
      page.on('request', (r) => { if (r.url().includes(`/games/${game}/audio/`)) clips.push(r.url()); });
      await open(page, game);
      await page.click('#startBtn');
      for (let li = 0; li < 3; li++) {
        if (li) await page.evaluate((l) => GR.dbg.startLevel(l), li);
        await ready(page);
        const before = clips.length;
        await page.waitForTimeout(700);
        const st = await page.evaluate(() => {
          const opts = [...document.querySelectorAll('#app .opts .opt')];
          const gap = document.querySelector('#app .gap');
          return {
            mode: GR.dbg.round.mode,
            marked: document.querySelectorAll('#app .opt.ok, #app .opt.no, #app .opt.right, #app .gap.filled, #app .target.filled, #nextBtn').length,
            fb: document.querySelector('#app .feedback').textContent,
            gap: gap ? gap.textContent.trim() : null,
            answered: GR.S.answered,
            alts: [...document.querySelectorAll('#app img')].map((i) => i.alt).join(''),
            aria: new Set(opts.map((b) => b.getAttribute('aria-label') || '')).size,
            looks: new Set(opts.map((b) => { const c = getComputedStyle(b); return c.borderColor + c.backgroundColor + c.opacity; })).size,
            heights: new Set(opts.map((b) => Math.round(b.getBoundingClientRect().height))).size,
            data: opts.map((b) => [...b.attributes].map((a) => a.name).filter((n) => !['class', 'type', 'data-opt', 'aria-label'].includes(n))).flat(),
            say: !document.getElementById('sayBtn').hidden,
          };
        });
        expect(st.marked, `L${li + 1}`).toBe(0);
        expect(st.fb).toBe('');
        expect(st.answered).toBe(false);
        expect(st.alts).toBe('');
        expect(st.aria).toBe(1);
        expect(st.looks, `L${li + 1} option styles`).toBe(1);
        if (st.mode !== 'find') expect(st.heights, `L${li + 1} option heights`).toBe(1);
        expect(st.data).toEqual([]);
        if (st.mode === 'gap') {
          expect(st.gap).toBe('');
          expect(st.say, 'the say button stays hidden in a gap round').toBe(false);
          expect(clips.length - before, 'no clip before a gap answer').toBe(0);
        }
        // a tap is the answer: then the sentence is said and the speaker shows
        await page.evaluate(() => GR.dbg.solveForTest());
        await expect(page.locator('#sayBtn')).toBeVisible();
      }
    });

    test('a miss: the tapped option turns red, the right one is shown, the sentence is revealed, Next moves on', async ({ page }) => {
      await open(page, game);
      await page.click('#startBtn');
      await ready(page);
      const rd = await page.evaluate(() => ({ full: GR.dbg.round.full, a: GR.dbg.round.it.a }));
      await page.evaluate(() => GR.dbg.missForTest());
      await expect(page.locator('#app .opt.no')).toHaveCount(1);
      await expect(page.locator('#app .opt.right')).toHaveCount(1);
      expect(await page.locator('#app .opt.right').getAttribute('data-opt')).toBe(rd.a);
      await expect(page.locator('.feedback .reveal')).toHaveText(rd.full);
      await page.waitForTimeout(2500);
      expect(await page.evaluate(() => GR.S.round)).toBe(0);   // a miss never auto-advances
      await page.click('#nextBtn');
      await page.waitForFunction(() => GR.S.round === 1, null, { timeout: 8000 });
      expect(await page.evaluate(() => GR.S.score)).toBe(0);
    });

    test('full run: 3 levels to the end card, zero errors, no /api/land under automation, one primary', async ({ page }) => {
      test.setTimeout(180000);
      const errs = [];
      page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
      page.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text()); });
      const land = await open(page, game);
      await page.click('#startBtn');
      for (let lv = 0; lv < 3; lv++) {
        const n = await page.evaluate(() => GR.S.rounds.length);
        for (let i = 0; i < n; i++) {
          await ready(page);
          expect(await page.evaluate(() => GR.S.lvl)).toBe(lv);
          expect(await page.evaluate(() => GR.dbg.solveForTest())).toBe(true);
          await expect(page.locator('#app .opt.ok')).toHaveCount(1);
          if (i < n - 1) await page.waitForFunction((k) => GR.S.round === k, i + 1, { timeout: 10000 });
        }
        if (lv < 2) {
          await expect(page.locator('#app .card h2')).toHaveText('Level done!', { timeout: 10000 });
          await expect(page.locator('#app .card .score')).toHaveText(`${n} / ${n}`);
          await page.click('#nextLevelBtn');
        }
      }
      await expect(page.locator('#app .card .cde-end')).toBeVisible({ timeout: 10000 });
      expect(await visiblePrimaries(page)).toBe(1);
      // the next-game link stays inside the grammar loop while it is held
      const next = await page.locator('#app .cde-end a[href^="/games/"]').first().getAttribute('href');
      expect(GRAMMAR_GAMES.some((g) => next.startsWith(`/games/${g}/`))).toBe(true);
      expect(errs).toEqual([]);
      expect(land).toEqual([]);
    });

    for (const vp of [{ width: 320, height: 568 }, { width: 360, height: 640 }, { width: 390, height: 844 }]) {
      test(`phone fit ${vp.width}x${vp.height}: sentence, options, speaker and Next on screen, ≥ 44 px, no sideways scroll`, async ({ page }) => {
        await page.setViewportSize(vp);
        await open(page, game);
        const sb = await page.locator('#startBtn').boundingBox();
        expect(sb.y + sb.height).toBeLessThanOrEqual(vp.height);
        await page.click('#startBtn');
        for (let lv = 0; lv < 3; lv++) {
          if (lv) await page.evaluate((l) => GR.dbg.startLevel(l), lv);
          // the longest sentence of the level first, then missed: the tallest screen (reveal + Next)
          await page.evaluate(() => {
            const rs = GR.S.rounds, len = (r) => (r.it.s + r.full + r.opts.join(' ')).length;
            const i = rs.reduce((b, r, k) => (len(r) > len(rs[b]) ? k : b), 0);
            [rs[0], rs[i]] = [rs[i], rs[0]];
            GR.S.round = 0; GR.dbg.redraw();
          });
          await page.waitForTimeout(250);
          expect(await fitProblems(page, ['#app .sent, #app .opts.chunks', '#app .opts .opt'], ['#app .opts .opt']), `L${lv + 1} before`).toEqual([]);
          await page.evaluate(() => GR.dbg.missForTest());
          await page.waitForTimeout(250);
          expect(await fitProblems(page, ['#app .opts .opt', '#sayBtn', '#nextBtn', '#app .feedback .reveal'], ['#app .opts .opt', '#sayBtn', '#nextBtn']), `L${lv + 1} after a miss`).toEqual([]);
          expect(await page.evaluate(() => scrollY)).toBe(0);
        }
      });
    }

    for (const lang of ['en', 'he', 'es']) {
      test(`language (${lang}): menu, play and a miss show no wrong-language interface text`, async ({ page }) => {
        await page.addInitScript((l) => localStorage.setItem('cde_lang', l), lang);
        await open(page, game);
        expect(await leak(page)).toEqual([]);
        await page.click('#startBtn');
        for (let li = 0; li < 3; li++) {
          if (li) await page.evaluate((l) => GR.dbg.startLevel(l), li);
          await ready(page);
          expect(await leak(page), `L${li + 1}`).toEqual([]);
          await page.evaluate(() => GR.dbg.missForTest());
          await page.waitForTimeout(150);
          expect(await leak(page), `L${li + 1} miss`).toEqual([]);
        }
        if (lang === 'he') await expect(page.locator('html')).toHaveAttribute('data-cde-lang', 'he');
      });
    }

    test('contrast: play-screen text is WCAG AA on the dark theme, before and after an answer', async ({ page }) => {
      await open(page, game);
      await page.click('#startBtn');
      const sel = '.hud-level, .hud-label, #app .sent, #app .opts .opt, .tip, .find-ask, .chip';
      for (let li = 0; li < 3; li++) {
        if (li) await page.evaluate((l) => GR.dbg.startLevel(l), li);
        await ready(page);
        expect(await contrastProblems(page, sel), `L${li + 1}`).toEqual([]);
        await page.evaluate(() => GR.dbg.missForTest());
        await page.waitForTimeout(100);
        expect(await contrastProblems(page, sel + ', .feedback, .feedback .reveal, #nextBtn, .gap, .target'), `L${li + 1} miss`).toEqual([]);
      }
    });

    for (const mode of ['warm', 'cold']) test(`speech sync (${mode}): a sentence never plays over the next round`, async ({ page }) => {
      test.skip(!!process.env.CI, 'speech-sync needs real audio output (CI has none)');
      test.setTimeout(90000);
      await instrumentSpeech(page, { audio: new RegExp(`/games/${game}/audio/`), visual: () => (window.GR && GR.dbg.roundKey) || '', answerSel: '#app .opts .opt' });
      await open(page, game);
      if (mode === 'cold') await cold(page);
      await page.click('#startBtn');
      for (let i = 0; i < 4; i++) {
        await ready(page);
        await page.waitForTimeout(600);
        if (i === 1) { await page.evaluate(() => GR.dbg.missForTest()); await page.waitForTimeout(200); await page.click('#nextBtn'); }
        else await page.evaluate(() => GR.dbg.solveForTest());
        await page.waitForFunction((k) => GR.S.round === k, i + 1, { timeout: 15000 });
      }
      await page.waitForTimeout(3000);
      const r = checkSpeech(await page.evaluate(() => window.__sync));
      expect(r.spoken).toBeGreaterThanOrEqual(4);
      expect(r.problems).toEqual([]);
    });
  });
}
