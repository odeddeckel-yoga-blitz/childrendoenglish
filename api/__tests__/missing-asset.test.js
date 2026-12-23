// A missing file under /assets/ must not be cached (A2618: the 404 went out with max-age=31536000, immutable).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import handler from '../missing-asset.js';

describe('missing /assets/ file', () => {
  it('answers 404 and tells the browser not to keep it', () => {
    const h = {}, res = { setHeader: (k, v) => { h[k.toLowerCase()] = v; }, end: (b) => { res.body = b; } };
    handler({}, res);
    expect(res.statusCode).toBe(404);
    expect(h['cache-control']).toBe('no-store');
    expect(h['content-type']).toMatch(/^text\/plain/);
  });
  it('vercel.json sends only /assets/ misses there, and real assets keep the one-year cache', () => {
    const v = JSON.parse(readFileSync('vercel.json', 'utf8'));
    expect(v.rewrites.filter((r) => r.destination === '/api/missing-asset').map((r) => r.source)).toEqual(['/assets/(.*)']);
    expect(v.headers.find((x) => x.source === '/assets/(.*)').headers[0].value).toContain('immutable');
  });
});
