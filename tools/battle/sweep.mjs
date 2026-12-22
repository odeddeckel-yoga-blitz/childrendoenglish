#!/usr/bin/env node
// Daily room deletion (owner OK 12-22). /privacy/ says a Class Battle room is deleted soon after it expires, but the API
// only sweeps when a visitor arrives (api/land.js, api/_lib/battleStore.js). A step of the daily spotlight workflow runs
// this, so a quiet night or a holiday can't keep a room for more than a day. Deletes ONLY expired rows; prints counts,
// never a room code or a name. Uses DATABASE_URL (the workflow's secret) and nothing else, so a local run with the
// read-only role can't reach it by accident.
import { neon } from '@neondatabase/serverless';
import { fileURLToPath } from 'node:url';
import { CREATE_WINDOW_MS } from '../../api/_lib/battleStore.js';

export async function sweep(sql, now = Date.now()) {
  // Players go with their room (ON DELETE CASCADE).
  const rooms = await sql`DELETE FROM cde_battle_rooms WHERE expires_at <= ${now} RETURNING 1 AS x`;
  const creates = await sql`DELETE FROM cde_battle_creates WHERE created_at <= ${now - CREATE_WINDOW_MS} RETURNING 1 AS x`;
  return { rooms: rooms.length, creates: creates.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const url = process.env.DATABASE_URL;
  if (!url) { console.log('battle-sweep: DATABASE_URL not set, nothing to do'); process.exit(0); }
  try {
    const { rooms, creates } = await sweep(neon(url));
    console.log(`battle-sweep: deleted ${rooms} expired room(s), ${creates} old create record(s)`);
  } catch (err) {
    // A red step, so a wrong role or a changed table is seen (the message is the database's own, never the URL).
    console.error(`::error::battle-sweep failed: ${String(err?.message || err).replace(/postgres\S+/g, '<url>').slice(0, 200)}`);
    process.exit(1);
  }
}
