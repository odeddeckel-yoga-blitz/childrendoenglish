import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

// The site has one database, named by CDE_DATABASE_URL (owner 12-22). The old names (DATABASE_URL, POSTGRES_URL) were left over
// from the time CDE shared another app's database: a missing setting must stop the writes and say so, never send them there.
const used = [];
vi.mock('@neondatabase/serverless', () => ({ neon: (url) => { used.push(url); return async () => []; } }));
const NAMES = ['CDE_DATABASE_URL', 'DATABASE_URL', 'POSTGRES_URL'];
const saved = Object.fromEntries(NAMES.map((k) => [k, process.env[k]]));
const res = () => { const r = { code: 0, setHeader() {} }; r.status = (c) => { r.code = c; return r; }; r.end = () => r; r.json = (b) => { r.body = b; return r; }; return r; };

describe('one database, one name', () => {
  beforeEach(() => { vi.resetModules(); used.length = 0; process.env.DATABASE_URL = 'postgres://old/shared'; process.env.POSTGRES_URL = 'postgres://old/shared'; delete process.env.CDE_DATABASE_URL; });
  afterEach(() => { for (const k of NAMES) if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; });

  it('without CDE_DATABASE_URL a count is dropped with a logged reason, not written to the old database', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { default: land } = await import('../land.js');
    const own = { host: 'childrendoenglish.com', origin: 'https://childrendoenglish.com', 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' };
    const r = res(); await land({ method: 'POST', headers: own, body: { batch: [{ e: 'ans_ok', i: 'cat' }] } }, r);
    expect(r.code).toBe(204);
    expect(used).toEqual([]);
    expect(err.mock.calls.flat().join(' ')).toContain('no-db-url');
    err.mockRestore();
  });

  it('no API file reads the old names', () => {
    const files = [...readdirSync('api').filter((f) => f.endsWith('.js')).map((f) => `api/${f}`), ...readdirSync('api/_lib').map((f) => `api/_lib/${f}`)];
    expect(files.length).toBeGreaterThan(5);
    expect(files.filter((f) => /process\.env\.(DATABASE_URL|POSTGRES)/.test(readFileSync(f, 'utf8')))).toEqual([]);
  });
});
