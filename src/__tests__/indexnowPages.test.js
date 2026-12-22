// After a push Bing hears about changed pages only, never about a page a test is holding (tools/seo/indexnow-pages.mjs, A2697).
import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { choosePages, heldUnits } from '../../tools/seo/indexnow-pages.mjs';

const U = (p) => `https://childrendoenglish.com${p}`;
const sm = (o) => new Map(Object.entries(o).map(([p, d]) => [U(p), d]));

describe('pages to tell Bing', () => {
  it('new pages and named pages; a build day on every page is not a change', () => {
    const r = choosePages({ before: sm({ '/a/': '2026-12-22', '/b/': '2026-12-22' }), now: sm({ '/a/': '2026-12-23', '/b/': '2026-12-23', '/new/': '2026-12-23' }), named: [U('/b/'), U('/gone/')] });
    expect(r).toEqual({ send: [U('/new/'), U('/b/')], held: [], notLive: [U('/gone/')] });
  });
  it('a real new date counts; losing or first getting a date does not', () => {
    const before = sm({ '/a/': '2026-12-20', '/b/': '2026-12-20', '/c/': '', '/d/': '2026-12-20', '/e/': '' });
    const now = sm({ '/a/': '2027-01-04', '/b/': '2026-12-20', '/c/': '2026-11-02', '/d/': '', '/e/': '' });
    expect(choosePages({ before, now }).send).toEqual([U('/a/')]);
  });
  it('the switch from build days to real dates tells nothing', () => {
    expect(choosePages({ before: sm({ '/a/': '2026-12-30', '/b/': '2026-12-30' }), now: sm({ '/a/': '2026-11-02', '/b/': '' }) }).send).toEqual([]);
  });
  it('a page held by an open read stays out, new or changed; a closed read holds nothing', () => {
    const held = heldUnits(['{"id":"x","units":["units_*","he_grade-1"],"status":"open"}', '{"id":"y","units":["he"],"status":"open"}', '{"id":"y","status":"done"}', 'broken'].join('\n'));
    expect(held).toEqual(['units_*', 'he_grade-1']);
    const r = choosePages({ before: sm({}), now: sm({ '/units/jet-1/unit-1/': '', '/he/grade-1/': '', '/he/': '', '/ar/units/jet-1/unit-1/': '' }), held });
    expect(r.send).toEqual([U('/he/'), U('/ar/units/jet-1/unit-1/')]);
    expect(r.held).toHaveLength(2);
  });
  it('the command takes --dry-run or nothing: anything else stops before it sends', () => {
    for (const a of [['--dryrun'], ['--dry-run', 'x'], ['--urls-file=x'], ['']]) expect(spawnSync('sh', ['tools/seo/indexnow-after-deploy.sh', ...a]).status, a.join(' ')).toBe(2);
    const r = spawnSync('node', ['tools/seo/indexnow-deploy.mjs', '--production', '--site', 'https://example.com', '--dryrun'], { encoding: 'utf8' });
    expect(r.status).toBe(2); expect(r.stderr).toContain('nothing sent');
  });
});
