import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// School web filters read our files. The print sheets' rude-word list travelled in plain text and the script broke right
// after it (jserrsig unit-sheets_143_syntax, 32 hits 11-15..12-19). The words here are one letter forward too.
const back = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 25) % 26) + 97));
const files = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  if (statSync(p).isDirectory()) return /^(images|audio|__tests__)$/.test(n) ? [] : files(p);
  return /\.(jsx?|mjs|html|json|txt)$/.test(n) ? [p] : [];
});

describe('school web filters', () => {
  it('no file we send to a browser has a strong rude word in plain text', () => {
    const re = new RegExp(['gvdl', 'xipsf', 'qpso', 'dvou', 'tmvu'].map(back).join('|'), 'i');
    const all = [...files('public'), ...files('src')];
    expect(all.length).toBeGreaterThan(100);
    expect(all.filter((f) => re.test(readFileSync(f, 'utf8')))).toEqual([]);
  });

  it('the word search still blocks the same list', () => {
    const code = /var BLOCK = new RegExp\('([a-z|]+)'/.exec(readFileSync('public/unit-sheets.js', 'utf8'))?.[1] || '';
    expect(createHash('sha256').update(back(code)).digest('hex')).toBe('9a39ce2be1c8f244ae618448672340eb715810cad765f98b0c488edd1f79c094');
  });
});
