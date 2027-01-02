// Honest <lastmod> dates for the sitemap.
//
// Until now every page carried the day of the build, and the site is built every day, so the sitemap said "all
// pages changed today" each day. A search engine learns to ignore a date like that, and then a page that really
// changed (a new title, a new section) gets no signal at all and can keep its old copy in the index for months.
//
// Now a page keeps its date until its own words change. Each build writes dist/sitemap-dates.json (one short
// fingerprint and one date per page); the next build reads the live copy of that file and carries a date forward
// wherever the fingerprint is the same. No file in the repository has to be kept up to date.
import { createHash } from 'crypto';

export const LEDGER_FILE = 'sitemap-dates.json';
const DAY = /^\d{4}-\d{2}-\d{2}$/;

// What a visitor reads: the title, the description and the text of the body. Tags are dropped, so a new asset
// file name or a moved attribute is not a change; scripts and styles are dropped for the same reason.
export function pageFingerprint(html) {
  const pick = (re) => (html.match(re)?.[1] || '').trim();
  const title = pick(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const description = pick(/<meta\s+name="description"\s+content="([^"]*)"/i);
  const body = html
    .replace(/^[\s\S]*?<body[^>]*>/i, '')
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return createHash('sha256').update(`${title}\n${description}\n${body}`).digest('hex').slice(0, 16);
}

// The earlier ledger, cleaned: only entries with a fingerprint and a real day that is not in the future.
export function cleanLedger(raw, today) {
  const out = {};
  const pages = raw && typeof raw === 'object' && raw.pages && typeof raw.pages === 'object' ? raw.pages : {};
  for (const [path, entry] of Object.entries(pages)) {
    if (!Array.isArray(entry)) continue;
    const [hash, day] = entry;
    if (typeof hash !== 'string' || !/^[0-9a-f]{16}$/.test(hash)) continue;
    if (typeof day !== 'string' || !DAY.test(day) || day > today) continue;
    out[path] = [hash, day];
  }
  return out;
}

// The date for one page: its earlier date while the fingerprint is the same, the build day when it is new or changed.
export function lastmodFor(path, hash, earlier, today) {
  const was = earlier[path];
  return was && was[0] === hash ? was[1] : today;
}

export function buildLedger(pages, earlier, today) {
  const out = {};
  for (const { path, hash } of pages) out[path] = [hash, lastmodFor(path, hash, earlier, today)];
  return out;
}

// Reads the ledger of the site that is live now. A build must never fail or hang on this: three short tries,
// and with no answer every page takes the build day, which is what the sitemap said before.
export async function fetchLiveLedger(site, { tries = 3, timeoutMs = 8000, fetchImpl = globalThis.fetch } = {}) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetchImpl(`${site}/${LEDGER_FILE}`, { signal: AbortSignal.timeout(timeoutMs) });
      if (res.status === 404) return { raw: null, note: 'no earlier dates on the live site yet' };
      if (res.ok) return { raw: await res.json(), note: 'earlier dates read from the live site' };
    } catch {
      // try again
    }
  }
  return { raw: null, note: 'WARNING: the live dates could not be read; every page takes the build day this time' };
}
