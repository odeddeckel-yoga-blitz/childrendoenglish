// The Hebrew of Letter Trail as the owner decided it (2 January 2027): each changed line, word for word, so a later edit cannot
// bring back the old wording without this file failing; the kept trace line; and no Hebrew maqaf after ו/ב/ל in the game's Hebrew.
// The five games before it: hebrewDecidedWhoWall.test.js, hebrewDecidedGrammar.test.js.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { heBidi } from '../../scripts/build-unit-pages.mjs';

const ROOT = process.cwd();
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
const he = (() => { const w = {}; new Function('window', read('public/games/letter-trail/l10n.js'))(w); return w.CDE_STRINGS.he; })();
const SEO = read('scripts/generate-seo-pages.js');
const heDesc = (slug) => SEO.match(new RegExp(`\\{ slug: '${slug}', name: '[^']+', desc: '([^']+)' \\}`))[1];

describe('Letter Trail: the Hebrew the owner decided', () => {
  it('row 20 (kept): the trace step', () => {
    expect(he.trace).toBe('הובילו את החילזון לאורך השביל.');
  });
  it('row 21: strokes in the wrong order', () => {
    expect(he.order).toBe('מתחילים בקו אחר. הסתכלו.');
  });
  it('row 22: after quiet seconds in the middle of a letter', () => {
    expect(he.goOn).toBe('המשיכו. כשתסיימו, לחצו על הכפתור הצהוב.');
  });
  it('row 23: a capital written as small as a small letter', () => {
    expect(he.size).toBe('כן! אות גדולה מגיעה מהקו העליון עד הקו התחתון.');
  });
  it('row 24: the line printed on every pencil sheet', () => {
    expect(he.sheetHow).toBe('מתחילים בנקודה עם המספר, ממשיכים לפי החיצים, ואחר כך כותבים על השורות הריקות.');
  });
  it('row 25: the Hebrew games page, end of the description; number and full stop stay on the right side', () => {
    const d = heDesc('letter-trail');
    expect(d).toBe('לומדים לכתוב את האותיות באנגלית: חילזון מראה איפה האות מתחילה ולאיזה כיוון, עוברים עליה על המסך ואז כותבים לבד. אותיות קטנות וגדולות, 13 שלבים, ודפי עבודה להדפסה.');
    expect(heBidi(d)).toContain('אותיות קטנות וגדולות, 13 שלבים, ודפי עבודה להדפסה.');
  });
  it('none of the old lines is back', () => {
    const all = JSON.stringify(he) + heDesc('letter-trail');
    for (const old of ['בא קודם', 'כשסיימתם', 'מהשורה העליונה', 'הולכים עם החיצים', 'לעיפרון']) expect(all).not.toContain(old);
  });
  it('no Hebrew maqaf after ו/ב/ל in the game\'s Hebrew (a plain hyphen)', () => {
    for (const [k, v] of Object.entries(he)) expect(String(v), k).not.toMatch(/[ובל]־/);
    expect(heDesc('letter-trail')).not.toMatch(/־/);
  });
});
