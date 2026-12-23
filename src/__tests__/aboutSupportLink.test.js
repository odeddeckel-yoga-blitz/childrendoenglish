// A1826 (owner 12-17): the Buy Me a Coffee link is on the About page only, in en and he (es waits until after 12-31),
// as a plain outbound link: no script, no embed, no tracking.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { join } from 'node:path';

const read = (f) => readFileSync(join(process.cwd(), f), 'utf8');
const URL = 'https://buymeacoffee.com/odeddeckelbaumapps';

describe('About page support link', () => {
  const builder = read('scripts/build-trust-pages.mjs');
  const copy = read('scripts/trust-copy.mjs');
  it('is a plain outbound link with noopener noreferrer, no script or embed', () => {
    expect(builder).toContain(`href="${URL}" rel="noopener noreferrer"`);
    expect(builder.match(/buymeacoffee/g).length).toBe(1);
    expect(builder).not.toMatch(/buymeacoffee[^\n]*(<script|<iframe)/);
  });
  it('has en and he copy, and no es copy yet', () => {
    const block = (l) => copy.slice(copy.indexOf(`  ${l}: {`), copy.indexOf('  },', copy.indexOf(`  ${l}: {`)));
    expect(block('en')).toContain('supportText');
    expect(block('he')).toContain('supportText');
    expect(block('es')).not.toContain('supportText');
  });
  it('is not on any game page', () => {
    for (const g of ['word-zapper', 'read-it', 'odd-one-out']) {
      expect(read(`public/games/${g}/index.html`)).not.toContain('buymeacoffee');
    }
  });
});
