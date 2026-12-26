// "/" is the hub (scripts/hub/), so the app's page moves out of the way: dist/index.html → dist/app/index.html, right after
// `vite build`. vercel.json sends /app and every app address there, and the service worker (vite.config.js) keeps it for
// offline use under the same new name. index.html stays the app's source: the dev server still opens the app at "/".
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** The app page is not a search result (the hub is): no index, and of the site's
 *  data only what describes the app itself. */
export function appShell(html) {
  const out = html
    .replace(/<meta name="robots" content="[^"]*"\s*\/?>/, '<meta name="robots" content="noindex, follow" />')
    .replace(/\s*<link rel="alternate" hreflang="[^"]*"[^>]*>/g, '')
    .replace(/\s*<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (m, json) => (JSON.parse(json)['@type'] === 'WebApplication' ? m : ''));
  if (!out.includes('content="noindex')) throw new Error('app-shell: no robots tag in index.html');
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const dist = join(import.meta.dirname, '..', 'dist');
  const from = join(dist, 'index.html');
  if (!existsSync(from)) { console.error('app-shell: run vite build first'); process.exit(1); }
  mkdirSync(join(dist, 'app'), { recursive: true });
  writeFileSync(from, appShell(readFileSync(from, 'utf8')));
  renameSync(from, join(dist, 'app', 'index.html'));
  console.log('App page moved: /app');
}
