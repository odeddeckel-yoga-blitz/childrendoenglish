// 12-01 AI-feel audit: /guides/learn-english-words-with-pictures/ said "almost effortless" (copy-lint cliché, ai-feel/copy-baseline.json).
// The guide pages must stay free of the copy-lint cliché list's worst offenders.
import { describe, it, expect, beforeAll } from 'vitest';
import { execFileSync } from 'child_process';
import process from 'process';
import { mkdtempSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '..', '..');
let html;
beforeAll(() => {
  const dist = mkdtempSync(join(tmpdir(), 'cde-cliche-'));
  execFileSync('node', [join(ROOT, 'scripts', 'generate-seo-pages.js')], { cwd: ROOT, env: { ...process.env, CDE_SEO_DIST: dist }, stdio: 'pipe' });
  html = readFileSync(join(dist, 'guides', 'learn-english-words-with-pictures', 'index.html'), 'utf8');
  rmSync(dist, { recursive: true, force: true });
}, 300000);

describe('picture-vocabulary guide copy', () => {
  it('has no "effortless" cliché', () => {
    const text = html.slice(html.indexOf('<body')).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
    expect(text).not.toMatch(/effortless/i);
  });
});
