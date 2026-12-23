// /he/ → KidsDoMath's Hebrew grade pages (scripts/kdm-he-links.mjs): two plain links, on the Hebrew home page only.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { KDM_HE_GRADES, kdmHeLine } from '../../scripts/kdm-he-links.mjs';

describe('KidsDoMath links on /he/', () => {
  it('two plain links to the Hebrew grade pages, never the /he/grade-<n> address that redirects', () => {
    const html = kdmHeLine();
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs).toEqual(KDM_HE_GRADES.map((g) => g.href));
    expect(hrefs).toHaveLength(2);
    for (const h of hrefs) expect(h).toMatch(/^https:\/\/kidsdomath\.com\/he\/math-games-for-grade-[1-8]$/);
    expect(html).not.toMatch(/utm_|rel=|target=/);
  });
  it('the page builder uses the line once', () => {
    expect(fs.readFileSync('scripts/generate-seo-pages.js', 'utf8').match(/\$\{kdmHeLine\(\)\}/g)).toHaveLength(1);
  });
});
