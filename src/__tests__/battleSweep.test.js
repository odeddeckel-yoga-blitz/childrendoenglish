import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sweep } from '../../tools/battle/sweep.mjs';

describe('daily Class Battle sweep (12-22)', () => {
  it('deletes only expired rooms and create records past their window', async () => {
    const calls = [];
    const sql = async (s, ...v) => { calls.push([s.join('?').replace(/\s+/g, ' '), v]); return calls.length === 1 ? [{ x: 1 }, { x: 1 }] : []; };
    expect(await sweep(sql, 1_000_000)).toEqual({ rooms: 2, creates: 0 });
    expect(calls).toEqual([
      ['DELETE FROM cde_battle_rooms WHERE expires_at <= ? RETURNING 1 AS x', [1_000_000]],
      ['DELETE FROM cde_battle_creates WHERE created_at <= ? RETURNING 1 AS x', [400_000]],
    ]);
  });

  it('runs in the daily workflow, after the picks are committed, and even when that step failed', () => {
    const yml = readFileSync('.github/workflows/spotlight-hourly.yml', 'utf8');
    const step = yml.slice(yml.indexOf('- name: Delete expired Class Battle rooms'));
    expect(yml.indexOf('- name: Delete expired')).toBeGreaterThan(yml.indexOf('- name: Commit if changed'));
    expect(step).toContain('if: ${{ !cancelled() }}');
    expect(step).toContain('node tools/battle/sweep.mjs');
  });
});
