// /he/ → the Hebrew grade pages of our maths site (scripts/kdm-he-links.mjs): one line with two plain links, in the
// grown-ups' block of the Hebrew home page only, below every game. One constant takes it off again.
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { KDM_HE_LIVE, KDM_HE_GRADES, kdmHeLine } from '../../scripts/kdm-he-links.mjs';
import { hubContext } from '../../scripts/hub/context.mjs';
import { heHomePage } from '../../scripts/hub/he-home.mjs';
import { homePage } from '../../scripts/hub/home-page.mjs';

const ROOT = join(import.meta.dirname, '..', '..');
const AGES = [{ slug: 'ages-6-7', ages: '6-7', grades: 'א׳-ב׳' }];
const NAMES = new Proxy({}, { get: (_, k) => String(k) });

describe('maths-site line on /he/', () => {
  it('the approved sentence, two plain links, never the /he/grade-<n> address that redirects', () => {
    const html = kdmHeLine(true);
    expect(html.replace(/<[^>]+>/g, '').trim()).toBe('לומדים גם חשבון? באתר השני שלנו, KidsDoMath, יש משחקי חשבון בעברית: לכיתה א׳ &middot; לכיתה ג׳');
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs).toEqual(KDM_HE_GRADES.map((g) => g.href));
    expect(hrefs).toEqual(['https://kidsdomath.com/he/math-games-for-grade-1', 'https://kidsdomath.com/he/math-games-for-grade-3']);
    expect(html).not.toMatch(/utm_|rel=|target=|־/);
    expect(html).toContain('<bdi dir="ltr">KidsDoMath</bdi>');
    expect(html.match(/min-height:44px/g)).toHaveLength(2);
  });
  it('off: nothing at all', () => {
    expect(kdmHeLine(false)).toBe('');
  });
  it('the Hebrew home page carries it once, after the grown-ups\' heading and after every game card; the English home not', () => {
    expect(KDM_HE_LIVE).toBe(true);
    const ctx = hubContext(ROOT);
    const he = heHomePage(ctx, { ages: AGES, names: NAMES, site: 'https://childrendoenglish.com' });
    expect(he.match(/href="https:\/\/kidsdomath\.com/g)).toHaveLength(2);
    const at = he.indexOf('id="kdm-he"');
    expect(at).toBeGreaterThan(he.indexOf('id="adults"'));
    expect(at).toBeGreaterThan(he.lastIndexOf('href="/games/'));
    expect(at).toBeLessThan(he.indexOf('id="faq"'));
    expect(homePage(ctx)).not.toMatch(/href="https:\/\/(www\.)?kidsdomath\.com/);
  });
});
