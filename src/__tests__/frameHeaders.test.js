// Who may iframe which page (12-14). Teachers embed game pages in an LMS (Canvas, Schoology, Google Sites); a blanket
// X-Frame-Options: DENY served them a blank box. Only the static, no-login game pages (/games/...) may be framed;
// the app, battle, projector, trust and every other page stay DENY. Vercel applies EVERY header rule whose source
// matches and cannot unset a header, so a key set by two matching rules would depend on override order: each
// framing key must come from exactly one rule per path.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '..', '..');
const { headers: rules } = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));

// Vercel compiles a source with path-to-regexp (strict, case-sensitive): '(...)' groups are raw regex,
// ':name(...)' is a named raw group, every other character is literal.
const toRe = (src) => {
  let out = '';
  for (let i = 0; i < src.length; i++) {
    const named = src.slice(i).match(/^:\w+(?=\()/);
    if (named) i += named[0].length;
    if (src[i] === '(') {
      let depth = 0, j = i;
      for (; j < src.length; j++) {
        if (src[j] === '\\') { j++; continue; }
        if (src[j] === '(') depth++;
        if (src[j] === ')' && --depth === 0) break;
      }
      out += src.slice(i, j + 1);
      i = j;
    } else out += src[i].replace(/[.*+?^${}|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${out}$`);
};

// key (lower-case) -> every value a matching rule sets, in rule order
const headerSets = (path) => {
  const m = {};
  for (const r of rules) {
    if (!toRe(r.source).test(path)) continue;
    for (const h of r.headers) (m[h.key.toLowerCase()] ??= []).push(h.value);
  }
  return m;
};
const final = (path) => Object.fromEntries(Object.entries(headerSets(path)).map(([k, v]) => [k, v.at(-1)]));
const frameAncestors = (csp) => (csp || '').split(';').map((d) => d.trim()).find((d) => d.startsWith('frame-ancestors'));

const gameIds = readdirSync(join(ROOT, 'public', 'games'))
  .filter((d) => statSync(join(ROOT, 'public', 'games', d)).isDirectory());
const EMBEDDABLE = ['/games/', '/games/word-zapper/', '/games/word-zapper/index.html', '/games/spelling-forge',
  ...gameIds.map((id) => `/games/${id}/`)];
const DENIED = ['/', '/app', '/app/', '/play', '/battle/', '/projector', '/projector/', '/privacy/', '/terms/',
  '/about/', '/teachers/', '/he/', '/es/', '/he/games/word-zapper/', '/es/games/word-zapper/',
  '/he/english-games/animals/', '/vocabulary/', '/api/land', '/games', '/gamesx/', '/x/games/word-zapper/',
  '/GAMES/word-zapper/', '/404.html'];

describe('framing headers by path (vercel.json)', () => {
  it('there are game pages to test', () => {
    expect(gameIds.length).toBeGreaterThan(5);
    expect(gameIds).toContain('word-zapper');
  });

  it.each(EMBEDDABLE)('%s may be framed by any site', (p) => {
    const h = final(p);
    expect(h['x-frame-options']).toBeUndefined();
    expect(frameAncestors(h['content-security-policy'])).toBe('frame-ancestors *');
  });

  it.each(DENIED)('%s stays DENY', (p) => {
    const h = final(p);
    expect(h['x-frame-options']).toBe('DENY');
    expect(frameAncestors(h['content-security-policy'])).toBe("frame-ancestors 'none'");
  });

  it.each([...EMBEDDABLE, ...DENIED])('%s gets each framing header from exactly one rule', (p) => {
    const sets = headerSets(p);
    expect(sets['content-security-policy']).toHaveLength(1);
    expect((sets['x-frame-options'] || []).length).toBeLessThanOrEqual(1);
  });

  it.each([...EMBEDDABLE, ...DENIED])('%s keeps the other security headers', (p) => {
    const h = final(p);
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['strict-transport-security']).toMatch(/max-age=31536000/);
    expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(h['permissions-policy']).toMatch(/camera=\(\)/);
  });

  it('the game CSP loosens frame-ancestors only (script-src etc. identical to the site CSP)', () => {
    const strip = (csp) => csp.split(';').map((d) => d.trim()).filter((d) => !d.startsWith('frame-ancestors')).join('; ');
    const game = final('/games/word-zapper/')['content-security-policy'];
    const site = final('/')['content-security-policy'];
    expect(strip(game)).toBe(strip(site));
    expect(site).toMatch(/script-src 'self'/);
  });
});
