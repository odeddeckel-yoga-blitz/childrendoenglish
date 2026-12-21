// @vitest-environment node
// 12-22 review: the picture for "brown" was #8B6914, an olive-mustard next to "golden" and "green"; a child could not name it brown.
import { it, expect } from 'vitest';
import { join } from 'node:path';
import sharp from 'sharp';

it('the "brown" swatch is a red-brown: green well below red, blue below green', async () => {
  const { data, info } = await sharp(join(import.meta.dirname, '..', '..', 'public', 'images', 'brown.webp')).raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => [...data.subarray((y * info.width + x) * info.channels, (y * info.width + x) * info.channels + 3)];
  const [r, g, b] = at(Math.round(info.width * 0.5), Math.round(info.height * 0.8));
  expect(r).toBeGreaterThan(90);
  expect(r).toBeLessThan(180);
  expect(g / r).toBeLessThan(0.62);
  expect(b).toBeLessThan(g);
});
