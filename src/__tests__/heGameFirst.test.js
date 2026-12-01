// A884 (12-01): /he/ grade and topic-word pages sent ~1% of visitors to a game: the first game link sat at 46% (grade-3) to 95% (months)
// of the page. They now carry the unit pages' Hebrew "play with these words" card at the top of <main>, except the pages whose
// he-headterms title test is still reading (scripts/he-gamefirst-hold.mjs, until 12-12).
import { describe, it, expect, beforeAll } from 'vitest';
import { execFileSync } from 'child_process';
import process from 'process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, relative } from 'path';
import { HE_GAMEFIRST_HOLD } from '../../scripts/he-gamefirst-hold.mjs';

const ROOT = join(import.meta.dirname, '..', '..');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
  d.isDirectory() ? walk(join(dir, d.name)) : d.name.endsWith('.html') ? [join(dir, d.name)] : []);
let pages, open;
function build(env) {
  const dist = mkdtempSync(join(tmpdir(), 'cde-gamefirst-'));
  execFileSync('node', [join(ROOT, 'scripts', 'generate-seo-pages.js')], { cwd: ROOT, env: { ...process.env, ...env, CDE_SEO_DIST: dist }, stdio: 'pipe' });
  const m = new Map();
  for (const f of walk(dist)) m.set('/' + relative(dist, f).replace(/index\.html$/, ''), readFileSync(f, 'utf8'));
  rmSync(dist, { recursive: true, force: true });
  return m;
}
beforeAll(() => { pages = build({}); open = build({ CDE_GAMEFIRST_NOHOLD: '1' }); }, 300000);

const target = (p) => /^\/he\/grade-\d\/$/.test(p) || (/^\/he\/english-words\/[^/]+\/$/.test(p));

describe('he game-first card', () => {
  it('with the hold lifted (12-13), every /he/ grade and topic page has the game within the first 15% of the page, before the word table', () => {
    const paths = [...open.keys()].filter(target);
    expect(paths.length).toBeGreaterThan(0);
    for (const p of paths) {
      const h = open.get(p);
      // position in the visible body markup (head, scripts and styles stripped, as the 12-01 diagnosis measured it)
      const body = h.slice(h.indexOf('<body')).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
      const b = body.indexOf('data-game-first=');
      expect(b, `${p} has no game card`).toBeGreaterThan(-1);
      expect(b / body.length, `${p} card at ${(100 * b / body.length).toFixed(0)}%`).toBeLessThan(0.15);
      const at = h.indexOf('data-game-first=');
      expect(at, `${p} card after the word table`).toBeLessThan(h.indexOf('<table'));
      expect(h).toMatch(/data-game-first="[a-z-]+" href="\/games\/[a-z-]+\/\?[^"]*lang=he[^"]*utm_medium=game_first/);
    }
  });
  it('locked pages (he-headterms test + grade-6 holdout) get no new element', () => {
    for (const p of HE_GAMEFIRST_HOLD) if (target(p)) expect(pages.get(p), p).not.toContain('data-game-first=');
  });
});
