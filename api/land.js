// Cookieless, no-PII aggregate landing counter (ported from kidsdomath).
// GA is consent-gated, so visitors who land from Google / an AI assistant and
// bounce before consenting are invisible — and ChatGPT is this site's largest
// external channel. Stores ONLY { day, page-class, source-class, n } tallies:
// no identifier, no IP, no device storage. Table: cde_land (shared Neon
// project childrendoenglish, CDE_DATABASE_URL — own project since 2026-10-17).
import { neon } from '@neondatabase/serverless';
import { safeEqual } from './_lib/safeCompare.js';
import { CREATE_WINDOW_MS } from './_lib/battleStore.js';
import { parseComponentBeacon, pgComponentStore, isBotUA } from './_lib/component-clicks-server.mjs';
import { WORDS, CATEGORIES } from '../src/data/words.js';
import { topicSlug } from '../src/data/topicPages.js';

// 'teachers' is reserved (11-08): the /teachers page doesn't exist yet; land-beacon.js already classes its path.
const PAGES = new Set(['home', 'vocab', 'hebrew', 'spanish', 'games', 'tool', 'flashcards', 'guide', 'app', 'unit', 'battle', 'teachers', 'other']);
const LANGS_OK = new Set(['en', 'he', 'es', 'ar']);
const SRCS = new Set(['direct', 'seo', 'ai', 'internal', 'external']);
// Bot opens and human opens (kit land-beacon.md, owner OK 11-12): a bot UA's arrival is stored as src 'bot@<src>' (not an
// open) and any other bot beacon as ONE bot_ev tally; the client sends 'hum@<src>' on a page's first trusted tap/key.
// Clients can never send bot@ or bot_ev (not in SRCS / HUM_SRC / LEARN_EVS). Opens = the plain SRCS words only.
const HUM_SRC = /^hum@(direct|seo|ai|internal|external)$/;

// Learning events (Word Learning Optimizer) — same cookieless aggregate model:
// ONLY { day, event-kind, content-item, n } tallies. The item is a WORD ID or
// mode name, never anything about the visitor. g_open = a real (non-webdriver)
// game page open per game id; g_start = a run actually started (spelling-forge); spot = a home-spotlight card click (w_<word>|g_<game>);
// ansm_ok/ansm_no = an answer split by probe (<word>@aud|img|txt) so the asset at
// fault is identifiable; wfb = explicit word feedback tap (<word>@img|aud|hard|ok);
// vis = once-per-day return bucket (new|r1|r2-7|r8-30|r31p|rpre — public/land-beacon.js), plus once per browser h1 |
//   fr1 | fr2-7 | fr8-30 (B1b return measurement, 12-12; pinned in EV_ITEM);
// ansx = a wrong quiz answer's pick (<target>@<chosen word id>);
// fcr = ladder flashcards reach (c1..c10|done) — where in the deck kids leave;
// pg/cta/mq = a static page's view / click into the app or a game / first
// mini-quiz tap, item = page-path key (public/land-beacon.js) → click-to-play rate; cta @ share-<wa|gc|teams|copy> = a unit-page share tap;
// onb = first-visit funnel step (create_view|create_done|q1_start|q1_done|q1_quit; q1_v2 = a first quiz under the 11-20 rules);
// qs = quiz start-source funnel: [new-]<menu|ladder|shared|letter|mywords|learn|again|quick|topic|map|missed|other>_<start|done|quit> (useQuizFlow;
//   missed = the missed-word re-quiz from the home Next card); plus <map|letter>_a<1-10> (12-19 trace, pinned in EV_ITEM);
// hn = the returning home's Next card: see_<mreq|path|game> (once per device-day) / next_<kind> (tapped);
//   mreq_notme = "Not me" on its missed-words card (src/utils/homeNext.js);
// aie/aiv = AI attribution v1 (kit land-beacon.md): item = engine (chatgpt|perplexity|copilot|
// gemini|claude|other); aie with every ai open, aiv once visible 5 s. Not opens.
// mp = Sound Pairs answer per sound contrast (<p-b|a-u|e-a|th|th-d|ee-i|v-w>_<ok|no>) — public/games/sound-pairs;
// cvc = Read It! answer per short vowel and activity (<a|i|o|u|e>_<r|h>_<ok|no>) — public/games/read-it;
// sheet = a unit-page activity sheet printed (bingo|search) — public/unit-sheets.js — or the word list copied as TSV (tsv, public/unit-practice.js);
// zv = a Word Zapper run's variant (<pics|words>-<all|animals|food|transport|things|nature>);
// rs = app result screen (UX baseline 2026-10-31): <lo|hi|quit>_<view|retry|next|nextquiz|again|more|lightning|game|menu>, lo = under 70%;
// ge = the way on from a game: <game>_<item>, both from closed lists (GE_GAMES, GE_ITEMS): end card, and since 12-25 the pause card,
//   the quiet offer, Keep playing and the Classroom link (public/games/next-game.js, end-card.js);
// ltw = Letter Twins answer per level and first letter (<bd|pb|pq|all>_<b|d|p|q>_<ok|no>) — public/games/letter-twins;
// qr = a printed sheet's QR code scanned (item = page path key, public/print-btn.js);
// bt = Class Battle use (create | start_p<1|2-5|6-15|16+> | join) — public/battle/battle.js.
// mqv/s15/prc/bpr/fmb = static-page depth (measure step 2, 11-08), item = the same page key as pg, each once per
// page view: mini-quiz >=50 % on screen while visible / visible 15 s in total / print button tapped / print dialog
// opened (beforeprint) / flashcard-maker Build tapped — public/land-beacon.js.
const LEARN_EVS = new Set(['ans_ok', 'ans_no', 'quiz_start', 'quiz_done', 'quiz_quit', 'letter', 'g_lvl', 'g_cmp', 'g_open', 'g_start', 'spot', 'ansm_ok', 'ansm_no', 'wfb', 'cyc_start', 'cyc_stage', 'cyc_done', 'vis', 'onb', 'ansx', 'fcr', 'pg', 'cta', 'mq', 'bt', 'qs', 'aie', 'aiv', 'sheet', 'mp', 'cvc', 'zv', 'b1r', 'wk', 'rq_ok', 'rq_no', 'rs', 'ge', 'qr', 'ltw', 't1', 'mm_menu', 'mm_ret', 'mm_pick', 'mm_mast', 'mm_tmast', 'mm_keep', 'mm_slip', 'pb', 'oo', 'rt', 'op', 'tf', 'fe', 'sb', 'bs', 'ss',
  // Games wave 3 (11-12), item shapes pinned in EV_ITEM: ld = Letter Drop l<1-3>_<word|miss|over>, sl = Shopping List
  // n<2-4>_<ok|no>, bi = Blend It <cvc word>_<ok|no>.
  'ld', 'sl', 'bi',
  // Standing optimizer sections (kit 1.59 §5.55, owner 11-04): movement between activities, page class → game,
  // returning-day start surface, script errors, phone load-speed buckets. Item shapes are pinned in EV_ITEM below.
  'g2', 'g3', 'hop', 'vp', 'rets', 'jserr', 'cwv',
  // Static-page depth (measure step 2, 11-08): item = a page key (no @), pinned in EV_ITEM.
  'mqv', 's15', 'prc', 'bpr', 'fmb',
  // Push method v2 (11-11): act = any action on a static page (once per view, item = its page key); jserrsig = a script
  // error's signature <file>_<line>_<type> (kit land-beacon.md §jserr; never message text), next to the plain jserr.
  'act', 'jserrsig',
  // jserx (kit land-beacon.md, KDM 11-12): an error from a script that isn't one of our files (extension / school filter
  // injection; CDE pages have no inline scripts) — counted apart so jserr means OUR code.
  'jserx',
  // One word memory (11-18, hold to after 11-28): rvw = the end-of-activity "words to review today" card and the short
  // review it opens — view_/open_<surface> (app|batch|game|unit|read|word), start, done. Counts only, pinned in EV_ITEM.
  'rvw',
  // Returning home "Next" card (every returning player): hn = see_/next_<kind>,
  // mreq_notme = "Not me" on the missed-words card. Daily totals, shapes pinned in EV_ITEM.
  'hn', 'mreq_notme',
  // cyd, knd, kna, wkn, nsd, nsf: the events of three ended split tests by device (5-step ladder, known on two days, a
  // door to one game on the landing). The site sends none of them; a page still open or kept in a browser's cache from
  // before may, so they are taken in their pinned shapes, with an arm.
  'cyd',
  // sfb (12-02, owner OK): an audio quiz revealed the written word because the kid may not hear it, item
  // <aq|lr|tr>_<fail|off|wait|replay> (AudioQuiz | Lightning audio | Today run "hear"; src/hooks/useSoundFallback.js).
  'sfb',
  // First-language hint (brief 11-21 #3b, src/utils/l1Hint.js), item = word id: l1h = a he/es gloss shown after a repeat
  // miss; l1n_ok/l1n_no = the first try at that word's NEXT encounter in a later quiz (all UI langs; en = no-hint control).
  'l1h', 'l1n_ok', 'l1n_no',
  'knd', 'kna', 'wkn',
  // Odd One Out wrong picks on the close level (A564, 12-06): <pair>_<picked word>_<the odd word>, wrong answers only,
  // pinned in EV_ITEM to the three close pairs. Counts only, no arm.
  'oow',
  'nsd', 'nsf',
  // Home page hub (12-25, owner OK): hub = which part of "/" or "/he/" was tapped, once per page view each, nine fixed
  // words (public/land-beacon.js). The game of the day there is spot @ g_<game>, as in the app.
  'hub',
  // Where the visitors of a game come from (12-26, owner OK): arr = <ai|seo|direct|external>@<page>, once per page load at
  // the first real tap or key. page = g-<game> | t-<topic page> | he-<Hebrew topic page> | list |
  // list-he, all from closed lists (EV_ITEM). Report: tools/reads/arrivals.mjs.
  'arr']);
// Visitor-arm suffix (kit land-beacon.md): a page of an ended split test appends ~0 / ~1 to the item. Accepted ONLY on
// these events; anywhere else the item is rejected. The site itself sends cyc_* and hn plain. cyd, knd, kna, wkn, nsd and
// nsf existed only for their split, so they must carry the arm.
export const ARM_EVS = new Set(['cyc_start', 'cyc_stage', 'cyc_done', 'hn', 'cyd', 'knd', 'kna', 'wkn', 'nsd', 'nsf']);
const ARM_SUFFIX = /~[01]$/;
const ARM_REQUIRED = new Set(['cyd', 'knd', 'kna', 'wkn', 'nsd', 'nsf']);
/** The item without its arm suffix, or null when the suffix isn't allowed here (or is missing where required). */
export function baseItem(e, i) {
  if (typeof i !== 'string') return null;
  const armed = ARM_SUFFIX.test(i);
  if (armed && !ARM_EVS.has(e)) return null;
  if (!armed && ARM_REQUIRED.has(e)) return null;
  return armed ? i.slice(0, -2) : i;
}
// Word tallies (12-22, review: thirty invented words became thirty rows): the item must name one of the site's own words.
// 60 days of real answers held 3 unknown ids, all words removed since. ansx = <asked>@<picked>, both known; the others
// may carry an @<probe>.
const WORD_IDS = new Set(WORDS.map((w) => w.id));
const WORD_EVS = new Set(['ans_ok', 'ans_no', 'ansm_ok', 'ansm_no', 'ansx', 'rq_ok', 'rq_no', 'l1h', 'l1n_ok', 'l1n_no', 'mm_mast', 'mm_slip', 'mm_keep', 'wfb']);
function knownWord(e, b) {
  if (!WORD_EVS.has(e)) return true;
  const [asked, picked] = b.split('@');
  return WORD_IDS.has(asked) && (e !== 'ansx' || WORD_IDS.has(picked));
}
// Daily ceilings, so a script can't fill the table or run a tally up without end. Real days (28 d to 12-22): at most
// 2,196 rows, 449 on one item, 72 on an item a split test reads.
export const ITEM_DAY_MAX = 3000;
export const ARM_ITEM_DAY_MAX = 500;
export const DAY_ROWS_MAX = 8000;
// Past DAY_ROWS_MAX only tallies that already have a row today still count. Looked up once a minute per instance.
let dayRows = { at: 0, full: false };
async function dayIsFull(q) {
  const now = Date.now();
  if (now - dayRows.at < 60_000) return dayRows.full;
  const [r] = await q`SELECT count(*)::int AS rows FROM cde_learn WHERE day = CURRENT_DATE`;
  const full = (r?.rows || 0) >= DAY_ROWS_MAX;
  if (full && !dayRows.full) console.error(`[land] ${DAY_ROWS_MAX} rows today: new tallies are dropped (cause=day-rows-cap)`);
  dayRows = { at: now, full };
  return full;
}

// Counts come from our own pages only: a browser names the sending page in Origin (Referer in old ones), and it must be
// the host that was asked (so previews and localhost work). Not a lock: a script can fake the header; the ceilings above
// are for that. Nothing from the header is stored.
export function fromOwnPage(req) {
  const h = req.headers || {};
  try { return !!h.host && new URL(h.origin || h.referer).host === h.host; } catch { return false; }
}

// distinct error signatures recorded per day; past this a NEW signature is dropped (a known one still counts)
export const JSERRSIG_DAY_CAP = 50;
const ITEM_RE = /^[a-z0-9@_-]{1,40}$/;
const AI_ATTR_RE = /^ai[ev]_(chatgpt|perplexity|copilot|gemini|claude|other)$/; // fixed engine enum (kit spec)
const SURF = '(g-[a-z0-9-]{1,30}|app|pg-[a-z]{1,12})';
const PAGE_KEY = /^[a-z0-9_-]{1,40}$/; // pg's item: the page path as a key (vocabulary_word for every word page)
const WORD_ID = /^[a-z0-9_-]{1,40}$/; // a vocabulary word id (l1n_*)
const HOW = /^(ladder|menu|hub|game|app|page|ext|direct)$/;
// Every game with an end card, and what is counted there (owner OK 12-25 for the pause .. classroom items: daily totals only).
export const GE_GAMES = ['word-zapper', 'category-conveyor', 'word-memory', 'picture-bingo', 'odd-one-out', 'spelling-forge', 'beginning-sounds',
  'missing-letter', 'letter-drop', 'simon-says', 'opposites', 'feelings', 'rhyme-time', 'letter-twins', 'sound-pairs', 'read-it', 'true-or-false',
  'shopping-list', 'three-blue-cats', 'robot-chef', 'treasure-map', 'who-is-it', 'word-in-the-wall', 'where-is-it',
  'pronoun-swap', 'yesterday-i', 'am-is-are', 'have-or-has', 'sentence-builder'];
export const GE_ITEMS = ['view-good', 'view-low', 'next', 'again', 'menu', 'ladder', // the end card
  'pause', 'pause-on', 'pause-other', 'pause-day', 'offer-view', 'offer-tap', 'easier-view', 'easier-tap', 'more', 'classroom'];
/** The pages of arr: every game, the topic pages in both languages, the two lists of games. */
export const ARR_PAGES = [...GE_GAMES.map((g) => `g-${g}`), ...CATEGORIES.map((c) => `t-${topicSlug(c)}`), ...CATEGORIES.map((c) => `he-${c}`), 'list', 'list-he'];
const EV_ITEM = {
  arr: new RegExp(`^(ai|seo|direct|external)@(${ARR_PAGES.join('|')})$`),
  ge: new RegExp(`^(${GE_GAMES.join('|')})_(${GE_ITEMS.join('|')})$`),
  g2: HOW, g3: HOW,
  hop: /^[a-z0-9-]{1,20}@[a-z0-9-]{1,20}$/,
  vp: /^[a-z]{1,12}$/,
  rets: new RegExp(`^${SURF}$`),
  jserr: new RegExp(`^${SURF}$`),
  jserx: new RegExp(`^${SURF}$`),
  cwv: new RegExp(`^(lcp|cls|inp)_(good|ni|poor)@${SURF}$`),
  ...Object.fromEntries(['mqv', 's15', 'prc', 'bpr', 'fmb', 'act'].map((e) => [e, PAGE_KEY])),
  // cta = a play click (item = page key) or a unit-page share tap (share-wa|gc|teams|copy, Factory idea #4 12-14);
  // pinned to the page-key shape: no @, no ~.
  cta: PAGE_KEY,
  jserrsig: /^[a-z0-9-]{1,24}_\d{1,5}_(type|ref|range|syntax|other)$/,
  ld: /^l[1-3]_(word|miss|over)$/,
  sl: /^n[2-4]_(ok|no)$/,
  bi: /^[a-z]{3}_(ok|no)$/,
  hub: /^(grade|start|topic|skill|learn|book|battle|back|fresh)$/,
  rvw: /^((view|open)_(app|batch|game|unit|read|word)|start|done)$/,
  hn: /^(see|next)_(mreq|path|game)$/,
  mreq_notme: /^tap$/,
  cyd: /^(start1|done1|start2)$/,
  knd: /^(ans|ret)$/,
  kna: /^(ok|no)$/,
  wkn: /^n(1|2-5|6-10|11-25|26-50|51-100|101p)$/,
  sfb: /^(aq|lr|tr)_(fail|off|wait|replay)$/,
  oow: /^(food-home|toys-sports|clothing-school)_[a-z-]{2,14}_[a-z-]{2,14}$/,
  l1n_ok: WORD_ID,
  l1n_no: WORD_ID,
  nsd: /^(land|tap|ret1|ret7)$/,
  // vis: the once-a-day return bucket, plus B1b (12-12) once per browser: h1 = first trusted play tap on its first-seen
  // day; fr<gap> = that browser's first return, by days since that day. Site D1/D7 = fr ÷ h1 (optimizer.mjs).
  vis: /^(new|r1|r2-7|r8-30|r31p|rpre|h1|fr1|fr2-7|fr8-30)$/,
  nsf: /^(app|door|page)$/,
  // qs: the start-source funnel [new-]<source>_<start|done|quit> (source = one lowercase word), plus the map/letter
  // answer counter <map|letter>_a<1-10> (12-19, owner OK as a branch build): which first-try answer a quiz started from
  // the topic map or the letter path reached — the trace for why ~35% of map starts and ~12% of letter starts never
  // finish. Daily totals only: no result, no word, no identifier. Any other _a item (another source, n > 10) is dropped.
  // REMOVE the _a branch on 2027-02-28 (with its sender in src/hooks/useQuizFlow.js handleQuizAnswer): a temporary trace.
  qs: /^((new-)?[a-z]{1,12}_(start|done|quit)|(map|letter)_a([1-9]|10))$/,
};

// Classify a DB failure so the function log names the REAL cause — the beacon
// itself must stay silent (204), and a silent beacon + a Neon quota = invisible
// data loss (KDM lost ~2h of events on 2026-10-22 that way).
function failCause(err) {
  const m = String(err?.message || err || '');
  if (/\b402\b|quota|exceeded|compute time|data transfer limit/i.test(m)) return 'neon-quota';
  if (/\b40[13]\b|password authentication|authentication failed|invalid.*(token|credential)|role .* does not exist/i.test(m)) return 'bad-credentials';
  if (/fetch failed|ECONN|ETIMEDOUT|ENOTFOUND|timeout|\b5\d\d\b/i.test(m)) return 'neon-unreachable';
  return 'other';
}
function logFail(where, err) {
  console.error(`[land] ${where} failed — cause=${failCause(err)} status=${err?.status ?? err?.code ?? '-'} msg=${String(err?.message || err).slice(0, 300)}`);
}

let ready = null;
let warnedNoUrl = false;
let ccStore = null;
function sql() {
  const url = process.env.CDE_DATABASE_URL;
  if (!url) {
    if (!warnedNoUrl) { warnedNoUrl = true; console.error('[land] no database URL configured — events are being DROPPED (cause=no-db-url)'); }
    return null;
  }
  const q = neon(url);
  if (!ready) {
    ready = Promise.all([
      q`CREATE TABLE IF NOT EXISTS cde_land (
        day date NOT NULL, page text NOT NULL, src text NOT NULL,
        lang text NOT NULL DEFAULT 'en', n bigint NOT NULL DEFAULT 0,
        PRIMARY KEY (day, page, src, lang))`,
      q`CREATE TABLE IF NOT EXISTS cde_learn (
        day date NOT NULL, ev text NOT NULL, item text NOT NULL,
        lang text NOT NULL DEFAULT 'en', n bigint NOT NULL DEFAULT 0,
        PRIMARY KEY (day, ev, item, lang))`,
    ]).catch((err) => { ready = null; throw err; }); // don't cache a failed init — it would drop every event until the next cold start
  }
  return q;
}

// Robots' tallies wait in this instance and go in with the next person's beacon. Written at once they woke the database
// themselves: on 12-27 robots sent more than half of all beacons and kept it awake for hours when nobody was here (Neon
// sleeps after 5 idle minutes). An instance that ends first loses its tallies, so bot@ and bot_ev are lower bounds; people's
// counts are written at once, as before. The day is the robot's day, not the day of the write.
const waiting = new Map(); // '<day> <page|-> <bot@src|-> <lang>' -> n
const WAIT_MAX = 500;
function holdBot(page, src, lang) {
  const k = [new Date().toISOString().slice(0, 10), page, src, lang].join(' ');
  if (waiting.has(k) || waiting.size < WAIT_MAX) waiting.set(k, (waiting.get(k) || 0) + 1);
}
async function writeBots(q) {
  const rows = [...waiting]; waiting.clear();
  while (rows.length) {
    const [k, n] = rows[0], [day, page, src, lang] = k.split(' ');
    try {
      if (page === '-') await q`INSERT INTO cde_learn (day, ev, item, lang, n) VALUES (${day}::date, 'bot_ev', 'batch', ${lang}, ${n})
                ON CONFLICT (day, ev, item, lang) DO UPDATE SET n = cde_learn.n + ${n}`;
      else await q`INSERT INTO cde_land (day, page, src, lang, n) VALUES (${day}::date, ${page}, ${src}, ${lang}, ${n})
                ON CONFLICT (day, page, src, lang) DO UPDATE SET n = cde_land.n + ${n}`;
    } catch (err) { for (const [key, m] of rows) waiting.set(key, (waiting.get(key) || 0) + m); throw err; } // kept for the next person
    rows.shift();
  }
}

// Class Battle promises a room is deleted ~30 min after creation, but its store
// (api/_lib/battleStore.js) only sweeps when someone touches battle. Every person's
// beacon lands here, so an abandoned room goes with the next visitor anywhere on
// the site (robots no longer reach the database). Throttled per instance; a missing table (no battle yet) is fine.
let lastBattleSweep = 0;
async function sweepBattleRooms(q) {
  const now = Date.now();
  if (now - lastBattleSweep < 60_000) return;
  lastBattleSweep = now;
  try { await q`DELETE FROM cde_battle_rooms WHERE expires_at <= ${now}`; } catch { /* table not created yet */ }
  // The per-client create log (audit A091) promises 10 minutes; same lazy sweep, same no-table tolerance.
  try { await q`DELETE FROM cde_battle_creates WHERE created_at <= ${now - CREATE_WINDOW_MS}`; } catch { /* table not created yet */ }
}

export default async function handler(req, res) {
  try {
    if (req.method === 'POST') {
      if (!fromOwnPage(req)) return res.status(204).end();
      let body = req.body;
      if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
      // Component clicks (kit infra/kpi): one page view's {cc:{t, r, i}} tally → ONE multi-row UPSERT into
      // component_daily (day, tpl, route, comp, imp, clk). Validated static ids only; bot user agents dropped.
      if (body && body.cc) {
        const rec = parseComponentBeacon(body, req.headers?.['user-agent'] || '');
        const q = rec && sql();
        if (q) {
          await ready; // sql() started the shared table init; awaiting it keeps a failure inside this try
          ccStore ||= pgComponentStore((text, params) => q.query(text, params));
          await ccStore.record(rec); // kit 1.50.1+: a failed table init is retried, not cached
        }
        return res.status(204).end();
      }
      const { g, s, batch } = body || {};
      // The UA is read for this test only: never stored or logged. A missing UA counts as a bot.
      const bot = isBotUA(req.headers?.['user-agent']);
      // Interface language of the session (multilang WS4) — validated, defaults 'en'
      const l = LANGS_OK.has(body?.l) ? body.l : 'en';
      // Learning-event batch: [{e, i}, ...] (≤30 per beacon, whitelisted kinds)
      if (Array.isArray(batch)) {
        if (bot) {
          if (batch.length > 0) holdBot('-', '-', l);
          return res.status(204).end();
        }
        const events = batch
          .filter(x => x && LEARN_EVS.has(x.e) && typeof x.i === 'string')
          // the shape checks run on the item without its arm suffix; the stored item keeps it (b3~1)
          .map(x => ({ e: x.e, i: x.i, b: baseItem(x.e, x.i) }))
          .filter(x => x.b !== null && ITEM_RE.test(x.b))
          .filter(x => (x.e !== 'aie' && x.e !== 'aiv') || AI_ATTR_RE.test(`${x.e}_${x.b}`))
          .filter(x => !EV_ITEM[x.e] || EV_ITEM[x.e].test(x.b))
          .filter(x => knownWord(x.e, x.b))
          .slice(0, 30);
        const q = sql();
        if (q && events.length > 0) {
          await ready;
          // Collapse duplicates client-side batches may contain
          const tally = new Map();
          for (const { e, i } of events) {
            const k = e + '\u0000' + i;
            tally.set(k, (tally.get(k) || 0) + 1);
          }
          const full = await dayIsFull(q);
          for (const [k, n] of tally) {
            const [e, i] = k.split('\u0000');
            if (e === 'jserrsig') {
              const [cap] = await q`SELECT bool_or(item = ${i}) AS known, count(*)::int AS seen FROM cde_learn
                WHERE day = CURRENT_DATE AND ev = 'jserrsig'`;
              if (cap && !cap.known && cap.seen >= JSERRSIG_DAY_CAP) continue;
            }
            const max = ARM_SUFFIX.test(i) ? ARM_ITEM_DAY_MAX : ITEM_DAY_MAX;
            if (full) {
              await q`UPDATE cde_learn SET n = LEAST(n + ${n}, ${max}) WHERE day = CURRENT_DATE AND ev = ${e} AND item = ${i} AND lang = ${l}`;
              continue;
            }
            await q`INSERT INTO cde_learn (day, ev, item, lang, n) VALUES (CURRENT_DATE, ${e}, ${i}, ${l}, ${n})
                    ON CONFLICT (day, ev, item, lang) DO UPDATE SET n = LEAST(cde_learn.n + ${n}, ${max})`;
          }
          await sweepBattleRooms(q);
          await writeBots(q);
        }
        return res.status(204).end();
      }
      if (!PAGES.has(g) || !(SRCS.has(s) || HUM_SRC.test(s))) return res.status(204).end();
      // a bot's arrival → bot@<src>; a bot "human" tally is just a bot event
      if (bot) {
        if (SRCS.has(s)) holdBot(g, 'bot@' + s, l); else holdBot('-', '-', l);
        return res.status(204).end();
      }
      const q = sql();
      if (q) {
        await ready;
        await q`INSERT INTO cde_land (day, page, src, lang, n) VALUES (CURRENT_DATE, ${g}, ${s}, ${l}, 1)
                ON CONFLICT (day, page, src, lang) DO UPDATE SET n = cde_land.n + 1`;
        await sweepBattleRooms(q);
        await writeBots(q);
      }
      return res.status(204).end();
    }
    if (req.method === 'GET') {
      const token = process.env.LAND_REPORT_TOKEN;
      // Authorization: Bearer <token> only (a ?key= token lands in access logs; removed 12-22, one month after the switch).
      const auth = req.headers?.authorization;
      const bearer = typeof auth === 'string' && auth.startsWith('Bearer ') ? auth.slice(7) : undefined;
      if (!safeEqual(bearer, token)) return res.status(403).json({ error: 'forbidden' });
      const days = Math.min(365, Math.max(1, Number(req.query.days) || 30));
      const q = sql();
      if (!q) return res.status(200).json({ days, rows: [], note: 'no database configured' });
      try {
        await ready;
        const rows = await q`SELECT day, page, src, lang, sum(n)::int AS n FROM cde_land
          WHERE day >= CURRENT_DATE - ${days}::int GROUP BY day, page, src, lang ORDER BY day DESC`;
        return res.status(200).json({ days, rows });
      } catch (err) {
        logFail('report read', err);
        return res.status(503).json({ error: 'database read failed', cause: failCause(err) });
      }
    }
    return res.status(405).end();
  } catch (err) {
    logFail(req.method === 'POST' ? 'beacon write' : 'request', err);
    return res.status(204).end(); // a beacon endpoint must never surface an error
  }
}
