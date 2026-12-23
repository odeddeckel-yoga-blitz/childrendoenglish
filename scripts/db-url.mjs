// The CDE read-only database URL for the daily runner (A917, 12-01): CDE_DATABASE_URL if set, else the read-only role's URL from
// ~/.config/cde/runner-ro-url (mode 600, SELECT-only, never printed, never committed). No neonctl login needed.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
export function dbUrl() {
  if (process.env.CDE_DATABASE_URL) return process.env.CDE_DATABASE_URL;
  try { return readFileSync(join(homedir(), '.config', 'cde', 'runner-ro-url'), 'utf8').trim() || undefined; } catch { return undefined; }
}
