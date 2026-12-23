import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// "Works offline" was only partly true (tested 12-22 with the server off: the app and the English games open; the Hebrew home,
// unit and word pages don't; quizzes only with words already seen). Owner 12-22: say what is true, in all three languages.
const CLAIM = /works? offline|no internet needed|without internet[.!]|offline use after|offline PWA|עובד(ת)? אופליין|ללא צורך באינטרנט|גם בלי חיבור לאינטרנט|funciona sin (conexi[oó]n|internet)|[uú]sala sin internet|sin necesidad de internet|practicar sin conexi[oó]n/i;
const QUESTION = /work offline\?|עובד אופליין\?|funciona sin (conexi[oó]n|internet)\?/gi;
const files = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? files(p) : /\.(html|txt)$/.test(n) ? [p] : []; });

describe('no page promises more offline use than there is', () => {
  it('sources: English, Hebrew, Spanish, page builders', () => {
    for (const f of ['index.html', 'src/utils/i18n.js', 'src/utils/i18n-he.js', 'src/utils/i18n-es.js', 'scripts/generate-seo-pages.js', 'scripts/build-trust-pages.mjs']) {
      const bad = readFileSync(f, 'utf8').split('\n').filter((l) => CLAIM.test(l.replace(/Partly works offline/g, '').replace(QUESTION, '')));
      expect(bad.map((l) => l.trim().slice(0, 120)), f).toEqual([]);
    }
  });
  it.runIf(existsSync('dist/index.html'))('the built pages, all of them', () => {
    const bad = files('dist').filter((p) => CLAIM.test(readFileSync(p, 'utf8').replace(/Partly works offline/g, '').replace(QUESTION, '')));
    expect(bad).toEqual([]);
  }, 60000);
});

describe('no page claims a test with children that did not happen (owner 12-22)', () => {
  it('the apps guide compares what each app says about itself, and claims no trial of its own', () => {
    const src = readFileSync('scripts/generate-seo-pages.js', 'utf8');
    expect(src).not.toMatch(/real kids|we tested|(after|by) testing each|our testers|tested (it |them )?with (kids|children|families)/i);
    expect(src).toContain('compared on what each app says about itself');
  });
});
