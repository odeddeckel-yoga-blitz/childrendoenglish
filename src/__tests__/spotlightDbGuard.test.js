// The daily game-and-word job must not end green when it could not read the database: a lost repo secret would leave both
// picks standing still behind green runs. The job file itself is never started here (it would read the real database).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { dbProblem, exitCodeFor } from '../../tools/spotlight/db-guard.mjs';

const read = (f) => readFileSync(join(import.meta.dirname, '..', '..', f), 'utf8');

describe('the daily job without a database address', () => {
  it('names the problem for a missing or malformed address, and none for a real one', () => {
    expect(dbProblem(undefined)).toMatch(/not set/);
    expect(dbProblem('')).toMatch(/not set/);
    expect(dbProblem("psql 'postgresql://u:p@h/db'")).toMatch(/bare connection string/);
    expect(dbProblem('"postgresql://u:p@h/db"')).toMatch(/bare connection string/);
    expect(dbProblem('postgresql://u:p@h/db?sslmode=require')).toBe('');
    expect(dbProblem('postgres://u:p@h/db')).toBe('');
  });
  it('never repeats the address in what it prints', () => {
    expect(dbProblem('secret-without-scheme')).not.toContain('secret-without-scheme');
  });
  it('ends red on GitHub and quietly on a developer machine', () => {
    expect(exitCodeFor({ GITHUB_ACTIONS: 'true' })).toBe(1);
    expect(exitCodeFor({})).toBe(0);
  });
  it('the job uses it before it opens the database, and has no green way out of its own', () => {
    const job = read('tools/spotlight/hourly.mjs');
    expect(job).toMatch(/if \(problem\) \{ console\.error\([^)]*\); process\.exit\(exitCodeFor\(process\.env\)\); \}/);
    expect(job.indexOf('dbProblem(url)')).toBeGreaterThan(0);
    expect(job.indexOf('dbProblem(url)')).toBeLessThan(job.indexOf('neon(url)'));
    expect(job).not.toMatch(/process\.exit\(0\)/);
  });
  it('the workflow runs once a day on a schedule', () => {
    expect(read('.github/workflows/spotlight-hourly.yml')).toMatch(/schedule:\s*\n\s*- cron: '\d+ \d+ \* \* \*'/);
  });
});
