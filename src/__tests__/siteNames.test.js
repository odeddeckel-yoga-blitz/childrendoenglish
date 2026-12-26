// A game was renamed because its working title was too near to somebody else's name. The old name may not be in any file the
// site is made from (public, the app, the page builders, the server); the build checks the finished site the same way.
import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { badNames } from '../../scripts/validate-names.mjs';

let dir = null;
afterEach(() => { if (dir) rmSync(dir, { recursive: true }); dir = null; });

describe('names that are not ours', () => {
  it('are in no file that reaches a visitor, nor in a file name', () => {
    expect(badNames(['public', 'src', 'api', 'scripts', 'index.html', 'vercel.json', 'sw-routes.js'].filter((p) => existsSync(p)))).toEqual([]);
  });
  it('are found in text, in an address and in a file name, however they are written', () => {
    const old = ['word', 'world'], Old = old.map((w) => w[0].toUpperCase() + w.slice(1));
    dir = mkdtempSync(join(tmpdir(), 'names-'));
    mkdirSync(join(dir, 'games', old.join('-')), { recursive: true });
    writeFileSync(join(dir, 'games', old.join('-'), 'shot.webp'), 'x');
    writeFileSync(join(dir, 'a.html'), `<h1>${Old.join(' ')}</h1>`); writeFileSync(join(dir, 'b.js'), `go('/games/${old.join('-')}/')`);
    writeFileSync(join(dir, 'c.json'), `{"n":"${Old.join('')}"}`); writeFileSync(join(dir, 'd.html'), 'Hear the word. The world does it. Word, world!');
    const found = badNames([dir]).map((x) => x.replace(dir, '').split(':')[0]).sort();
    expect(found).toEqual(['/a.html', '/b.js', '/c.json', `/games/${old.join('-')}/shot.webp`]);
  });
  it('stop the build', () => {
    expect(JSON.parse(readFileSync('package.json', 'utf8')).scripts.postbuild).toMatch(/^node scripts\/validate-names\.mjs dist && /);
  });
});
