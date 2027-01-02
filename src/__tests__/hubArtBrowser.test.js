// The practice app draws with the hub's drawings (src/components/Pic.jsx imports scripts/hub/art.mjs). When the grammar games gave
// art.mjs an import of scripts/art/grammar.mjs, which reads files with node:fs, every page of the app stopped at its first line in a
// browser (Vite: 'Module "node:url" has been externalized for browser compatibility'), while every unit test stayed green: they run
// in Node. So: nothing the app imports may reach a Node built-in, and the copy of the three scenes stays equal to its source.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { WHERE_SCENES } from '../../scripts/art/where-scenes.mjs';
import { WHERE_ART } from '../../scripts/art/grammar.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..');
const BUILTIN = new Set(builtinModules);
const specs = (src) => [...src.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:^|[\s;])(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|(?:^|[\s;])import\s*['"]([^'"]+)['"]/gm)].map((m) => m[1] || m[2]);
const file = (from, s) => {
  const base = resolve(dirname(from), s);
  return [base, `${base}.js`, `${base}.jsx`, `${base}.mjs`, join(base, 'index.js')].find((f) => existsSync(f) && statSync(f).isFile());
};

/** Node built-ins reached from a file through its static imports: [[file, specifier]] */
export function nodeImports(start) {
  const seen = new Set(), out = [], todo = [start];
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f) || !/\.(m?js|jsx)$/.test(f)) continue;
    seen.add(f);
    for (const s of specs(readFileSync(f, 'utf8'))) {
      if (s.startsWith('node:') || BUILTIN.has(s.split('/')[0])) out.push([f.slice(ROOT.length + 1), s]);
      else if (s.startsWith('.')) { const g = file(f, s); if (g) todo.push(g); }
    }
  }
  return out;
}

const appFiles = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  if (statSync(p).isDirectory()) return /__tests__/.test(n) ? [] : appFiles(p);
  return /\.(m?js|jsx)$/.test(n) && !/\.test\./.test(n) ? [p] : [];
});

describe('the app runs in a browser', () => {
  it('nothing the app imports reaches a Node built-in', () => {
    expect(nodeImports(join(ROOT, 'src/components/Pic.jsx'))).toEqual([]);
    expect(appFiles(join(ROOT, 'src')).flatMap((f) => nodeImports(f))).toEqual([]);
  });
  it('the check sees a Node import behind a relative one (grammar.mjs has them)', () => {
    expect(nodeImports(join(ROOT, 'scripts/art/grammar.mjs')).map(([, s]) => s)).toContain('node:fs');
  });
  it('the three scenes of the hub are the ones grammar.mjs draws', () => {
    expect(WHERE_SCENES).toEqual(WHERE_ART);
  });
});
