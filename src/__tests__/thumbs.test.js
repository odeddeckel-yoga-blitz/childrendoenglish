import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { THUMB, thumbSet } from '../../scripts/build-thumbs.mjs';
import { SW_IMAGE_RE } from '../../sw-routes.js';

// List pages show photos at 48-128 px and load small copies of them (owner 12-22).
describe('small photo copies', () => {
  it('one candidate only, so a 3x screen cannot pick the 512 px original; not in the offline photo cache', () => {
    expect(thumbSet('cat')).toBe('srcset="/thumbs/cat.webp"');
    expect(thumbSet('cat', 's')).toBe('srcset="/thumbs/s/cat.webp"');
    expect(SW_IMAGE_RE.test('/thumbs/cat.webp')).toBe(false);
    expect(THUMB.m.px).toBeGreaterThanOrEqual(2 * 128); // sharp on a 2x screen at the largest shown size
    expect(THUMB.s.px).toBeGreaterThanOrEqual(2 * 48);
  });

  const page = (p) => readFileSync(`dist/${p}/index.html`, 'utf8');
  it.runIf(existsSync('dist/thumbs'))('the heaviest list pages stay light, and every copy they ask for exists', () => {
    for (const [p, maxKb] of [['vocabulary/animals', 1400], ['vocabulary', 250], ['vocabulary/food', 1200], ['vocabulary/animals/hebrew', 1300]]) {
      let bytes = 0;
      for (const [tag, src] of page(p).matchAll(/<img [^>]*src="(\/images\/[^"]+)"[^>]*>/g)) {
        const file = `dist${/srcset="([^"]+)"/.exec(tag)?.[1] || src}`;
        expect(existsSync(file), file).toBe(true);
        bytes += statSync(file).size;
      }
      expect(Math.round(bytes / 1024), p).toBeLessThan(maxKb);
    }
  });
});
