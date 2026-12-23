// Small copies of the word photos for pages that show them small (owner 12-22: the Animals page loaded 73 photos of 512 px,
// 3.8 MB, to show them at 128 px). dist/thumbs/<id>.webp = 256 px (shown at 96-128 px), dist/thumbs/s/<id>.webp = 112 px (48 px).
// The page keeps src="/images/<id>.webp" (what Google Images knows) and a one-candidate srcset, so a browser always takes the
// small copy, also on 3x phone screens. /thumbs/ is outside /images/, so the app's offline photo cache is not affected.
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const THUMB = { m: { dir: 'thumbs', px: 256 }, s: { dir: 'thumbs/s', px: 112 } };
/** The attributes that make an <img src="/images/<id>.webp"> load its small copy. */
export const thumbSet = (id, size = 'm') => `srcset="/${THUMB[size].dir}/${id}.webp"`;

export async function buildThumbs({ from = 'public/images', to = 'dist' } = {}) {
  const { default: sharp } = await import('sharp');
  const files = readdirSync(from).filter((f) => f.endsWith('.webp'));
  for (const { dir } of Object.values(THUMB)) mkdirSync(join(to, dir), { recursive: true });
  let next = 0;
  const worker = async () => {
    while (next < files.length) {
      const f = files[next++];
      for (const { dir, px } of Object.values(THUMB)) await sharp(join(from, f)).resize(px, px, { fit: 'cover', withoutEnlargement: true }).webp({ quality: 78 }).toFile(join(to, dir, f));
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return files.length;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  if (!existsSync('dist')) { console.error('build-thumbs: run vite build first'); process.exit(1); }
  const t = Date.now();
  console.log(`Thumbnails: ${await buildThumbs()} photos in ${((Date.now() - t) / 1000).toFixed(1)} s`);
}
