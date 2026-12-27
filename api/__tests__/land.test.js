/**
 * /api/land fails QUIET to the client (204) but must log the real cause, and a
 * failed table-init must not be cached (it would drop every event until the
 * next cold start). Lesson: KDM lost ~2h of events at a Neon quota, 2026-10-22.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';

let mode = 'ok';
const calls = [];
let rowsToday = 0; // the daily row count's answer
let capRow = null; // the jserrsig daily-cap SELECT's answer (null = no rows yet)
const fail = () => {
  if (mode === 'quota') throw Object.assign(new Error('Server error (HTTP status 402): Your project has exceeded the compute time quota'), { status: 402 });
  if (mode === 'auth') throw new Error('password authentication failed for user "neondb_owner"');
};
vi.mock('@neondatabase/serverless', () => ({
  neon: () => Object.assign(async (strings, ...values) => {
    calls.push({ sql: strings.join('?'), values });
    fail();
    if (/AS rows FROM cde_learn/.test(strings.join('?'))) return [{ rows: rowsToday }];
    return /bool_or/.test(strings.join('?')) && capRow ? [capRow] : [];
  }, {
    query: async (text, params) => { calls.push({ sql: text, values: params }); fail(); return []; },
  }),
}));

const res = () => { const r = { code: 0 }; r.status = (c) => { r.code = c; return r; }; r.end = () => r; r.json = (b) => { r.body = b; return r; }; return r; };
// A real browser UA: since the bot filter (11-12) a missing UA counts as a bot.
const BROWSER = { host: 'childrendoenglish.com', origin: 'https://childrendoenglish.com', 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' };
const beacon = { method: 'POST', headers: BROWSER, body: { batch: [{ e: 'ans_ok', i: 'cat' }] } };

describe('api/land failure logging', () => {
  let handler, err;
  beforeEach(async () => {
    vi.restoreAllMocks();
    vi.resetModules();
    process.env.CDE_DATABASE_URL = 'postgres://x';
    err = vi.spyOn(console, 'error').mockImplementation(() => {});
    ({ default: handler } = await import('../land.js'));
  });

  it('logs cause=neon-quota and still answers 204', async () => {
    mode = 'quota';
    const r = res(); await handler(beacon, r);
    expect(r.code).toBe(204);
    expect(err.mock.calls[0][0]).toMatch(/cause=neon-quota status=402/);
  });

  it('logs cause=bad-credentials', async () => {
    mode = 'auth';
    await handler(beacon, res());
    expect(err.mock.calls[0][0]).toMatch(/cause=bad-credentials/);
  });

  it('recovers after a failed init instead of caching the rejection', async () => {
    mode = 'quota';
    await handler(beacon, res());
    mode = 'ok'; err.mockClear();
    const r = res(); await handler(beacon, r);
    expect(r.code).toBe(204);
    expect(err).not.toHaveBeenCalled();
  });
});

describe('api/land learn-event whitelist', () => {
  it('records the newer learn events and drops unknown ones', async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../land.js');
    calls.length = 0;
    const batch = [{ e: 'fcr', i: 'c3' }, { e: 'fcr', i: 'done' }, { e: 'ansx', i: 'arrow@airplane' }, { e: 'g_start', i: 'spelling-forge' }, { e: 'pg', i: 'vocabulary_ages-6-8' }, { e: 'cta', i: 'games' }, { e: 'mq', i: 'vocabulary_word' }, { e: 'bt', i: 'start_p6-15' }, { e: 'qs', i: 'new-ladder_start' }, { e: 'aie', i: 'chatgpt' }, { e: 'aiv', i: 'perplexity' }, { e: 'aie', i: 'bing' }, { e: 'sheet', i: 'bingo' }, { e: 'mp', i: 'ee-i_no' }, { e: 'cvc', i: 'o_h_ok' }, { e: 'zv', i: 'words-animals' }, { e: 'b1r', i: '3-hear' }, { e: 'wk', i: 'pin' }, { e: 'rq_ok', i: 'towel' }, { e: 'rs', i: 'lo_retry' }, { e: 'ge', i: 'word-zapper_next' }, { e: 'qr', i: 'printable-flashcards_animals' }, { e: 'ltw', i: 'bd_d_no' }, { e: 't1', i: 'g-letter-twins' }, { e: 'mm_keep', i: 'towel' }, { e: 'pb', i: 'two_ok' }, { e: 'oo', i: 'animals-food_no' }, { e: 'rt', i: 'mixed_ok' }, { e: 'nope', i: 'x' }];
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch, l: 'he' } }, r);
    expect(r.code).toBe(204);
    const written = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
    expect(written).toEqual(expect.arrayContaining(['fcr:c3', 'fcr:done', 'ansx:arrow@airplane', 'g_start:spelling-forge', 'pg:vocabulary_ages-6-8', 'cta:games', 'mq:vocabulary_word', 'bt:start_p6-15', 'qs:new-ladder_start', 'aie:chatgpt', 'aiv:perplexity', 'sheet:bingo', 'mp:ee-i_no', 'cvc:o_h_ok', 'zv:words-animals', 'b1r:3-hear', 'wk:pin', 'rq_ok:towel', 'rs:lo_retry', 'ge:word-zapper_next', 'qr:printable-flashcards_animals', 'ltw:bd_d_no', 't1:g-letter-twins', 'mm_keep:towel', 'pb:two_ok', 'oo:animals-food_no', 'rt:mixed_ok']));
    expect(written).not.toContain('aie:bing');
    expect(written.some((w) => w.startsWith('nope'))).toBe(false);
  });
});

describe('api/land first-quiz version marker (11-20)', () => {
  it('records onb q1_v2 next to q1_start', async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../land.js');
    calls.length = 0;
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch: [{ e: 'onb', i: 'q1_start' }, { e: 'onb', i: 'q1_v2' }], l: 'en' } }, r);
    expect(r.code).toBe(204);
    const written = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
    expect(written).toEqual(expect.arrayContaining(['onb:q1_start', 'onb:q1_v2']));
  });
});

describe('api/land the way on from a game (12-25)', () => {
  it('records ge only for a known game and a listed item, as a daily total without a person or device', async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler, GE_ITEMS } = await import('../land.js');
    const send = async (items) => {
      calls.length = 0;
      const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch: items.map((i) => ({ e: 'ge', i })), l: 'en' } }, r);
      expect(r.code).toBe(204);
      return calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql));
    };
    for (const it of GE_ITEMS) expect((await send([`word-memory_${it}`])).map((c) => c.values.slice(0, 2).join(':')), it).toEqual([`ge:word-memory_${it}`]);
    expect(await send(['word-memory_pause-x', 'word-memory_other', 'no-game_pause', 'pause', 'word-memory_pause_7', 'word-memory'])).toEqual([]);
    const [row] = await send(['opposites_classroom']);
    expect(row.sql).toMatch(/\(day, ev, item, lang, n\)/);
  });
});

describe('api/land sound-fallback reveals (11-21)', () => {
  it('records sfb only as <surface>_<reason>', async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../land.js');
    calls.length = 0;
    const batch = [{ e: 'sfb', i: 'aq_wait' }, { e: 'sfb', i: 'aq_fail' }, { e: 'sfb', i: 'lr_replay' }, { e: 'sfb', i: 'tr_off' }, { e: 'sfb', i: 'aq_other' }, { e: 'sfb', i: 'apple' }];
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch, l: 'en' } }, r);
    expect(r.code).toBe(204);
    const written = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
    expect(written).toEqual(expect.arrayContaining(['sfb:aq_wait', 'sfb:aq_fail', 'sfb:lr_replay', 'sfb:tr_off']));
    expect(written).not.toContain('sfb:aq_other');
    expect(written).not.toContain('sfb:apple');
  });
});

describe('api/land games wave 2 events', () => {
  it('records the Opposites / True or False / Feelings / Sentence Builder answer events', async () => {
    // own batch: the endpoint keeps the first 30 events of a batch, and the list above is near that
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../land.js');
    calls.length = 0;
    const batch = [{ e: 'op', i: 'hot_ok' }, { e: 'tf', i: 'is_no' }, { e: 'fe', i: 'shy_ok' }, { e: 'sb', i: 'article_no' }, { e: 'bs', i: 'b_ok' }, { e: 'ss', i: 'trap_no' }];
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch, l: 'en' } }, r);
    expect(r.code).toBe(204);
    const written = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
    expect(written).toEqual(expect.arrayContaining(['op:hot_ok', 'tf:is_no', 'fe:shy_ok', 'sb:article_no', 'bs:b_ok', 'ss:trap_no']));
  });
});

describe('api/land games wave 3 events', () => {
  it('records Letter Drop / Shopping List / Blend It events in their pinned shapes and drops malformed ones', async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../land.js');
    calls.length = 0;
    const batch = [{ e: 'ld', i: 'l1_word' }, { e: 'ld', i: 'l3_over' }, { e: 'sl', i: 'n3_no' }, { e: 'bi', i: 'cat_ok' },
      { e: 'ld', i: 'l4_word' }, { e: 'sl', i: 'n5_ok' }, { e: 'bi', i: 'zebra_ok' }];
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch, l: 'he' } }, r);
    expect(r.code).toBe(204);
    const written = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
    expect(written).toEqual(expect.arrayContaining(['ld:l1_word', 'ld:l3_over', 'sl:n3_no', 'bi:cat_ok']));
    for (const bad of ['ld:l4_word', 'sl:n5_ok', 'bi:zebra_ok']) expect(written).not.toContain(bad);
  });

  it('records the word-memory review tally (rvw) in its pinned shapes and drops anything else', async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../land.js');
    calls.length = 0;
    const good = ['view_game', 'open_game', 'view_app', 'open_batch', 'view_unit', 'open_read', 'start', 'done'];
    const bad = ['view_cat', 'open_game_x', 'cat', 'done_app', 'view_word@cat'];
    const batch = [...good, ...bad].map((i) => ({ e: 'rvw', i }));
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch, l: 'he' } }, r);
    expect(r.code).toBe(204);
    const written = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
    expect(written).toEqual(expect.arrayContaining(good.map((i) => `rvw:${i}`)));
    for (const b of bad) expect(written).not.toContain(`rvw:${b}`);
  });

  it('records a tap on a part of the home page (hub) under nine fixed words and drops anything else', async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../land.js');
    calls.length = 0;
    const good = ['grade', 'start', 'topic', 'skill', 'learn', 'book', 'battle', 'back', 'fresh'];
    const bad = ['day', 'grade-3', 'g12', 'topic_animals', 'learn~1', 'start@cat', 'starts', 'Grade', 'word-zapper'];
    const batch = [...good, ...bad].map((i) => ({ e: 'hub', i }));
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch, l: 'he' } }, r);
    expect(r.code).toBe(204);
    const written = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
    expect(written.filter((w) => w.startsWith('hub:')).sort()).toEqual(good.map((i) => `hub:${i}`).sort());
  });
});

describe('api/land returning-home Next card events (owner D4 11-26)', () => {
  it('records hn / mreq_notme in their pinned shapes and drops malformed ones', async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../land.js');
    calls.length = 0;
    const good = [['hn', 'see_mreq'], ['hn', 'see_path'], ['hn', 'next_game'], ['hn', 'next_mreq'], ['mreq_notme', 'tap']];
    // the old split's arm events are gone; an id-like item, an unknown kind, a name: all dropped
    const bad = [['hn', 'player_abc123'], ['hn', 'next_quiz'], ['hn', 'day'], ['hn_on', 'day'], ['hn_off', 'asg'], ['mreq_notme', 'alex']];
    const batch = [...good, ...bad].map(([e, i]) => ({ e, i }));
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch, l: 'he' } }, r);
    expect(r.code).toBe(204);
    const written = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
    expect(written).toEqual(expect.arrayContaining(good.map((x) => x.join(':'))));
    for (const b of bad) expect(written).not.toContain(b.join(':'));
  });
});

describe('api/land visitor-arm suffix (a cached page of the ended ladder split)', () => {
  it('keeps ~0/~1 on the ladder tallies and the cyd funnel, rejects it everywhere else', async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../land.js');
    calls.length = 0;
    const good = [['cyc_start', 'b0~1'], ['cyc_start', 'b0~0'], ['cyc_stage', 'b12_conv~0'], ['cyc_done', 'b3~1'],
      ['cyc_done', 'l-ab~0'], ['hn', 'see_path~1'], ['hn', 'next_game~1'],
      ['cyd', 'start1~0'], ['cyd', 'done1~1'], ['cyd', 'start2~1'],
      // what the site sends: plain items
      ['cyc_start', 'b0'], ['cyc_stage', 'b0_fc'], ['cyc_done', 'b0']];
    const bad = [
      ['ans_ok', 'cat~1'], ['quiz_start', 'audio~0'], ['rvw', 'start~1'], ['pg', 'home~1'], // suffix on other events
      ['cyc_start', 'b0~2'], ['cyc_start', 'b0~1~1'], ['cyc_start', 'b0~'], ['cyc_start', '~1'], // bad arm / shape
      ['hn', 'see_quiz~1'], // the base item still has to match its pinned shape
      ['cyd', 'start1'], ['cyd', 'start3~1'], ['cyd', 'done2~0'], // cyd: arm required, fixed steps
    ];
    const batch = [...good, ...bad].map(([e, i]) => ({ e, i }));
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch, l: 'en' } }, r);
    expect(r.code).toBe(204);
    const written = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
    expect(written).toEqual(expect.arrayContaining(good.map((x) => x.join(':'))));
    for (const b of bad) expect(written).not.toContain(b.join(':'));
    expect(written.some((w) => w.startsWith('ans_ok:cat'))).toBe(false);
  });
});

describe('api/land events of the ended known-on-two-days split (a cached page)', () => {
  it('keeps knd / kna / wkn with an arm in their pinned shapes, drops them without one', async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../land.js');
    calls.length = 0;
    const good = [['knd', 'ans~0'], ['knd', 'ret~1'], ['kna', 'ok~0'], ['kna', 'no~1'], ['wkn', 'n1~1'], ['wkn', 'n26-50~1'],
      ['wkn', 'n101p~1']];
    const bad = [['kna', 'ok'], ['knd', 'ans'], ['wkn', 'n1'], // arm required
      ['kna', 'cat~1'], ['knd', 'd2~0'], ['wkn', 'n7~1'], ['wkn', 'n1~1~0'], ['kna', 'ok~2'], // pinned shapes
      ['ans_ok', 'cat~1'], ['l1h', 'cat~0'], ['sfb', 'aq_fail~1']]; // the suffix stays off every other event
    const batch = [...good, ...bad].map(([e, i]) => ({ e, i }));
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch, l: 'en' } }, r);
    expect(r.code).toBe(204);
    const written = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
    expect(written.sort()).toEqual(good.map((x) => x.join(':')).sort());
  });
});

describe('api/land miss help (no split since 12-22)', () => {
  it('takes no miss-help split events and no arm on l1n_*', async () => {
    vi.resetModules(); mode = 'ok'; process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../land.js');
    calls.length = 0;
    const batch = [['l1n_ok', 'classroom'], ['l1n_no', 'icecream'], ['l1n_ok', 'classroom~0'], ['mhd', 'miss~0'], ['mhs', 'image~1'], ['l1h', 'classroom~1']].map(([e, i]) => ({ e, i }));
    await handler({ method: 'POST', headers: BROWSER, body: { batch, l: 'he' } }, res());
    expect(calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':')).sort()).toEqual(['l1n_no:icecream', 'l1n_ok:classroom']);
  });
});

describe('api/land events of the ended no-setup door split (a cached page)', () => {
  it('keeps nsd / nsf with an arm in their pinned shapes, drops them without one', async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../land.js');
    calls.length = 0;
    const good = [['nsd', 'land~0'], ['nsd', 'land~1'], ['nsd', 'tap~1'], ['nsf', 'app~0'], ['nsf', 'door~1'], ['nsf', 'page~0']];
    const bad = [['nsd', 'land'], ['nsf', 'app'], // arm required
      ['nsd', 'shown~1'], ['nsf', 'std~0'], ['nsf', 'banana~1'], ['nsd', 'land~2'], ['nsf', 'door~1~0'], // pinned shapes
      ['onb', 'q1_done~1'], ['t1', 'app~0']]; // the suffix stays off every other event
    const batch = [...good, ...bad].map(([e, i]) => ({ e, i }));
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch, l: 'he' } }, r);
    expect(r.code).toBe(204);
    const written = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
    expect(written.sort()).toEqual(good.map((x) => x.join(':')).sort());
  });
});

describe('api/land B1 return measurement (12-12): nsd ret1/ret7 with an arm, vis h1/fr pinned', () => {
  it('keeps the return items in their pinned shapes and drops everything else', async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../land.js');
    calls.length = 0;
    const good = [['nsd', 'ret1~0'], ['nsd', 'ret1~1'], ['nsd', 'ret7~0'], ['nsd', 'ret7~1'],
      ['vis', 'h1'], ['vis', 'fr1'], ['vis', 'fr2-7'], ['vis', 'fr8-30'],
      ...['new', 'r1', 'r2-7', 'r8-30', 'r31p', 'rpre'].map((b) => ['vis', b])]; // the existing buckets still pass
    const bad = [['nsd', 'ret1'], ['nsd', 'ret7'], // arm required
      ['nsd', 'ret2~1'], ['nsd', 'ret30~0'], ['nsd', 'ret1~2'], // pinned shapes
      ['vis', 'h1~1'], ['vis', 'fr1~0'], // no arm on vis
      ['vis', 'd3'], ['vis', 'fr31p'], ['vis', 'h2'], ['vis', 'fr0'], ['vis', '2026-12-12'], ['vis', 'x']]; // nothing else
    const batch = [...good, ...bad].map(([e, i]) => ({ e, i }));
    expect(batch.length).toBeLessThanOrEqual(30);
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch, l: 'en' } }, r);
    expect(r.code).toBe(204);
    const written = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
    expect(written.sort()).toEqual(good.map((x) => x.join(':')).sort());
  });
});

describe('api/land first-language hint events (11-21 #3b)', () => {
  it('records l1h / l1n_ok / l1n_no per word id with the UI language, drops a malformed item', async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../land.js');
    calls.length = 0;
    const batch = [{ e: 'l1h', i: 'classroom' }, { e: 'l1n_ok', i: 'classroom' }, { e: 'l1n_no', i: 'towel' }, { e: 'l1h', i: 'Bad Item!' }];
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch, l: 'he' } }, r);
    expect(r.code).toBe(204);
    const rows = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 3).join(':'));
    expect(rows).toEqual(expect.arrayContaining(['l1h:classroom:he', 'l1n_ok:classroom:he', 'l1n_no:towel:he']));
    expect(rows.some((x) => x.includes('Bad Item'))).toBe(false);
  });
});

describe('api/land standing-section events (kit 1.59 §5.55)', () => {
  it('records g2/g3/hop/vp/rets/jserr/cwv in their pinned shapes and drops malformed ones', async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../land.js');
    calls.length = 0;
    const good = [{ e: 'g2', i: 'hub' }, { e: 'g3', i: 'ladder' }, { e: 'hop', i: 'flashcards@word-zapper' }, { e: 'vp', i: 'vocab' },
      { e: 'rets', i: 'g-read-it' }, { e: 'jserr', i: 'app' }, { e: 'jserr', i: 'pg-hebrew' }, { e: 'cwv', i: 'lcp_poor@g-spelling-forge' }, { e: 'cwv', i: 'cls_good@app' }];
    const bad = [{ e: 'g2', i: 'google' }, { e: 'hop', i: 'flashcards' }, { e: 'vp', i: 'vocab_word' }, { e: 'jserr', i: 'TypeError' },
      { e: 'cwv', i: 'lcp_2400@app' }, { e: 'cwv', i: 'ttfb_good@app' }, { e: 'rets', i: 'x' }];
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch: [...good, ...bad], l: 'en' } }, r);
    expect(r.code).toBe(204);
    const written = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
    expect(written.sort()).toEqual(good.map((x) => `${x.e}:${x.i}`).sort());
  });
});

describe('api/land any action + error signature (push method v2, 11-11)', () => {
  let handler;
  beforeEach(async () => {
    vi.resetModules();
    mode = 'ok'; capRow = null;
    process.env.CDE_DATABASE_URL = 'postgres://x';
    ({ default: handler } = await import('../land.js'));
    calls.length = 0;
  });
  const written = () => calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));

  it('records act per page key and jserrsig only as <file>_<line>_<type> (no message text)', async () => {
    const good = [{ e: 'act', i: 'vocabulary_word' }, { e: 'act', i: 'printable-flashcards_animals' },
      { e: 'jserrsig', i: 'category-conveyor-game_412_type' }, { e: 'jserrsig', i: 'inline_0_other' }];
    const bad = [{ e: 'act', i: 'vocabulary@word' }, { e: 'jserrsig', i: 'game_12_TypeError' }, { e: 'jserrsig', i: 'cannot read x_1_type' },
      { e: 'jserrsig', i: 'a-very-long-script-file-name-x_1_type' }, { e: 'jserrsig', i: 'game_123456_type' }, { e: 'jserrsig', i: 'game_1' }];
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch: [...good, ...bad], l: 'en' } }, r);
    expect(r.code).toBe(204);
    expect(written().sort()).toEqual(good.map((x) => `${x.e}:${x.i}`).sort());
  });

  it('drops a NEW signature once 50 distinct ones are in today, still counts a known one', async () => {
    capRow = { known: false, seen: 50 };
    await handler({ method: 'POST', headers: BROWSER, body: { batch: [{ e: 'jserrsig', i: 'game_9_ref' }] } }, res());
    expect(written()).toEqual([]);
    capRow = { known: true, seen: 50 };
    await handler({ method: 'POST', headers: BROWSER, body: { batch: [{ e: 'jserrsig', i: 'game_9_ref' }] } }, res());
    expect(written()).toEqual(['jserrsig:game_9_ref']);
    capRow = { known: false, seen: 49 };
    await handler({ method: 'POST', headers: BROWSER, body: { batch: [{ e: 'jserrsig', i: 'game_10_ref' }] } }, res());
    expect(written()).toEqual(['jserrsig:game_9_ref', 'jserrsig:game_10_ref']);
  });
});

describe('api/land component clicks (kit infra/kpi)', () => {
  let handler;
  beforeEach(async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    vi.spyOn(console, 'error').mockImplementation(() => {});
    ({ default: handler } = await import('../land.js'));
    calls.length = 0;
  });
  const cc = { cc: { t: 'vocab-category', r: '/vocabulary/animals', i: [['main0.card0', 1, 2], ['site-head.link0', 1, 0], ['bad id!', 1, 1]] } };
  const ua = { host: 'childrendoenglish.com', origin: 'https://childrendoenglish.com', 'user-agent': 'Mozilla/5.0 (iPhone)' };

  it('writes one multi-row UPSERT per beacon, valid ids only', async () => {
    const r = res(); await handler({ method: 'POST', headers: ua, body: cc }, r);
    expect(r.code).toBe(204);
    const ups = calls.filter((c) => /INSERT INTO component_daily/.test(c.sql));
    expect(ups).toHaveLength(1);
    expect(ups[0].values.slice(1, 3)).toEqual(['vocab-category', '/vocabulary/animals']);
    expect(ups[0].values[3]).toEqual(['main0.card0', 'site-head.link0']);
    expect(calls.some((c) => /cde_land|cde_learn \(day/.test(c.sql) && /INSERT/.test(c.sql))).toBe(false);
  });

  it('drops bot user agents and malformed payloads', async () => {
    await handler({ method: 'POST', headers: { host: 'childrendoenglish.com', origin: 'https://childrendoenglish.com', 'user-agent': 'Googlebot/2.1' }, body: cc }, res());
    await handler({ method: 'POST', headers: ua, body: { cc: { t: 'X Y', r: '/a', i: [['a', 1, 0]] } } }, res());
    expect(calls.some((c) => /component_daily/.test(c.sql))).toBe(false);
  });

  it('retries the table init after a failure', async () => {
    mode = 'quota';
    const r = res(); await handler({ method: 'POST', headers: ua, body: cc }, r);
    expect(r.code).toBe(204);
    mode = 'ok'; calls.length = 0;
    await handler({ method: 'POST', headers: ua, body: cc }, res());
    expect(calls.filter((c) => /INSERT INTO component_daily/.test(c.sql))).toHaveLength(1);
  });
});

describe('api/land static-page depth events (measure step 2, 11-08)', () => {
  let handler;
  beforeEach(async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    ({ default: handler } = await import('../land.js'));
    calls.length = 0;
  });

  it('records mqv/s15/prc/bpr/fmb with a page key and drops other item shapes', async () => {
    const good = [{ e: 'mqv', i: 'vocabulary_word' }, { e: 's15', i: 'vocabulary_word' }, { e: 's15', i: 'printable-flashcards_animals_spanish' },
      { e: 'prc', i: 'printable-flashcards_animals' }, { e: 'bpr', i: 'tools_flashcard-maker' }, { e: 'fmb', i: 'tools_flashcard-maker' },
      { e: 'prc', i: 'tools_flashcard-maker' }];
    const bad = [{ e: 'mqv', i: 'cat@img' }, { e: 's15', i: 'Vocabulary_Word' }, { e: 'fmb', i: '' }];
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch: [...good, ...bad], l: 'es' } }, r);
    expect(r.code).toBe(204);
    const written = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
    expect(written.sort()).toEqual(good.map((x) => `${x.e}:${x.i}`).sort());
  });

  it('counts a landing on the reserved teachers page class, not on an unknown one', async () => {
    await handler({ method: 'POST', headers: BROWSER, body: { g: 'teachers', s: 'seo', l: 'he' } }, res());
    await handler({ method: 'POST', headers: BROWSER, body: { g: 'parents', s: 'seo', l: 'he' } }, res());
    const landed = calls.filter((c) => /INSERT INTO cde_land/i.test(c.sql)).map((c) => c.values[0]);
    expect(landed).toEqual(['teachers']);
  });
});

describe('api/land bot and human opens (kit land-beacon.md, 11-12)', () => {
  let handler;
  beforeEach(async () => {
    vi.resetModules(); mode = 'ok'; calls.length = 0;
    process.env.CDE_DATABASE_URL = 'postgres://x';
    ({ default: handler } = await import('../land.js'));
  });
  const landRow = () => calls.find((c) => /INSERT INTO cde_land/.test(c.sql));
  const learnRows = () => calls.filter((c) => /INSERT INTO cde_learn/.test(c.sql));

  it('a browser arrival is a plain open', async () => {
    await handler({ method: 'POST', headers: BROWSER, body: { g: 'vocab', s: 'seo', l: 'en' } }, res());
    expect(landRow().values.slice(0, 2)).toEqual(['vocab', 'seo']);
  });
  const person = () => handler({ method: 'POST', headers: BROWSER, body: { g: 'other', s: 'direct' } }, res());
  const bots = (table) => calls.filter((c) => c.sql.includes(`INSERT INTO ${table}`) && c.sql.includes('::date'));
  const crawl = (ua, body) => handler({ method: 'POST', headers: { host: BROWSER.host, origin: BROWSER.origin, ...(ua ? { 'user-agent': ua } : {}) }, body }, res());
  const GOOGLE = 'Mozilla/5.0 (compatible; Googlebot/2.1)';

  // 12-27: robots alone kept the database awake for hours at night
  it('a robot alone never touches the database, not even to make the tables', async () => {
    await crawl(GOOGLE, { g: 'vocab', s: 'seo' });
    await crawl(GOOGLE, { batch: [{ e: 'pg', i: 'vocabulary_word' }] });
    await crawl('curl/8.4.0', { g: 'games', s: 'hum@seo' });
    expect(calls).toEqual([]);
  });
  it("a crawler or a missing UA is stored as bot@<src> with the next person's visit, added up, never as an open", async () => {
    await crawl(GOOGLE, { g: 'vocab', s: 'seo' }); await crawl(GOOGLE, { g: 'vocab', s: 'seo' }); await crawl('', { g: 'home', s: 'ai' });
    await person();
    const day = new Date().toISOString().slice(0, 10);
    expect(bots('cde_land').map((c) => c.values.slice(0, 5))).toEqual([[day, 'vocab', 'bot@seo', 'en', 2], [day, 'home', 'bot@ai', 'en', 1]]);
    calls.length = 0; await person();
    expect(bots('cde_land')).toEqual([]);   // once
  });
  it("robots' tallies survive a failed write and go in with the next person", async () => {
    await crawl(GOOGLE, { g: 'vocab', s: 'seo' });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mode = 'quota'; await person(); mode = 'ok'; calls.length = 0;
    await handler(beacon, res());           // a batch carries them too
    expect(bots('cde_land').map((c) => c.values[4])).toEqual([1]);
  });
  it('hum@<src> from a browser is stored; a client cannot send bot@ itself', async () => {
    await handler({ method: 'POST', headers: BROWSER, body: { g: 'games', s: 'hum@ai' } }, res());
    expect(landRow().values[1]).toBe('hum@ai');
    calls.length = 0;
    await handler({ method: 'POST', headers: BROWSER, body: { g: 'games', s: 'bot@ai' } }, res());
    await handler({ method: 'POST', headers: BROWSER, body: { g: 'games', s: 'hum@nope' } }, res());
    expect(landRow()).toBeUndefined();
  });
  it("a bot's event batch (or its hum@) becomes ONE bot_ev tally", async () => {
    const curl = { host: 'childrendoenglish.com', origin: 'https://childrendoenglish.com', 'user-agent': 'curl/8.4.0' };
    await handler({ method: 'POST', headers: curl, body: { batch: [{ e: 'pg', i: 'vocabulary_word' }, { e: 's15', i: 'vocabulary_word' }] } }, res());
    await handler({ method: 'POST', headers: curl, body: { g: 'games', s: 'hum@seo' } }, res());
    await person();
    expect(bots('cde_land')).toEqual([]);
    expect(bots('cde_learn').map((c) => [c.sql.includes("'bot_ev'"), c.values[2]])).toEqual([[true, 2]]);
  });
  it('a client cannot send bot_ev; jserx takes a surface', async () => {
    await handler({ method: 'POST', headers: BROWSER, body: { batch: [{ e: 'bot_ev', i: 'batch' }, { e: 'jserx', i: 'pg-hebrew' }, { e: 'jserx', i: 'inline_0_type' }] } }, res());
    expect(learnRows().map((c) => c.values.slice(0, 2))).toEqual([['jserx', 'pg-hebrew']]);
  });
});

describe('api/land report token (audit 11-18: constant-time compare)', () => {
  let handler;
  beforeEach(async () => {
    vi.restoreAllMocks(); vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    process.env.LAND_REPORT_TOKEN = 'report-token-1';
    ({ default: handler } = await import('../land.js'));
  });

  it('403s any ?key=, the right token included: it would land in access logs', async () => {
    for (const key of ['report-token-1', 'report-token-2', undefined, ['report-token-1']]) {
      const r = res(); await handler({ method: 'GET', headers: BROWSER, query: { key } }, r);
      expect(r.code).toBe(403);
    }
  });

  it('accepts the report token as an Authorization: Bearer header and rejects a wrong one', async () => {
    const r = res(); await handler({ method: 'GET', headers: { ...BROWSER, authorization: 'Bearer report-token-1' }, query: {} }, r);
    expect(r.code).toBe(200);
    for (const authorization of ['Bearer report-token-2', 'report-token-1', 'Bearer ']) {
      const bad = res(); await handler({ method: 'GET', headers: { ...BROWSER, authorization }, query: {} }, bad);
      expect(bad.code).toBe(403);
    }
  });

  it('403s every key when no token is configured', async () => {
    delete process.env.LAND_REPORT_TOKEN;
    const r = res(); await handler({ method: 'GET', headers: { ...BROWSER, authorization: 'Bearer ' }, query: {} }, r);
    expect(r.code).toBe(403);
  });
});

describe('api/land oow: Odd One Out wrong picks on the close level (A564)', () => {
  it('keeps <pair>_<picked>_<odd> for the three close pairs only', async () => {
    vi.resetModules();
    mode = 'ok';
    process.env.CDE_DATABASE_URL = 'postgres://x';
    const { default: handler } = await import('../land.js');
    calls.length = 0;
    const good = ['toys-sports_doll_swimming', 'food-home_bread_lamp', 'clothing-school_sunglasses_calculator'];
    const bad = ['animals-food_cat_apple', 'toys-sports_doll', 'toys-sports_Doll_kite', 'toys-sports_doll_kite~1', 'toys-sports_a_kite'];
    const batch = [...good, ...bad].map((i) => ({ e: 'oow', i }));
    const r = res(); await handler({ method: 'POST', headers: BROWSER, body: { batch, l: 'en' } }, r);
    expect(r.code).toBe(204);
    const written = calls.filter((c) => /INSERT INTO cde_learn/i.test(c.sql)).map((c) => c.values.slice(0, 2).join(':'));
    for (const i of good) expect(written).toContain('oow:' + i);
    for (const i of bad) expect(written).not.toContain('oow:' + i);
  });
});

describe('api/land abuse limits (review 12-22)', () => {
  let handler, mod;
  beforeEach(async () => {
    vi.restoreAllMocks(); vi.resetModules(); calls.length = 0; mode = 'ok'; capRow = null; rowsToday = 0;
    process.env.CDE_DATABASE_URL = 'postgres://x';
    mod = await import('../land.js'); handler = mod.default;
  });
  const post = async (headers, body) => { const r = res(); await handler({ method: 'POST', headers, body }, r); return r.code; };
  const ua = BROWSER['user-agent'];
  const writes = () => calls.filter((c) => /^\s*(INSERT|UPDATE)/.test(c.sql));

  it('counts only what our own pages send: any other page, a sandboxed frame or no page at all is dropped with a 204', async () => {
    const body = { batch: [{ e: 'quiz_start', i: 'audio' }] };
    const own = 'childrendoenglish.com';
    for (const h of [
      { host: own }, { host: own, origin: 'https://evil.example' }, { host: own, origin: 'null' },
      { host: own, origin: `https://${own}.evil.example` }, { host: own, referer: `https://evil.example/${own}` }, { origin: `https://${own}` },
    ]) {
      expect(await post({ ...h, 'user-agent': ua }, body)).toBe(204);
      expect(await post({ ...h, 'user-agent': ua }, { g: 'home', s: 'seo' })).toBe(204);
      expect(await post({ ...h, 'user-agent': ua }, { cc: { t: 'game', r: '/games/x', i: [['a', 1, 0]] } })).toBe(204);
    }
    expect(calls).toHaveLength(0);
    for (const h of [
      { host: own, origin: `https://${own}` }, { host: own, referer: `https://${own}/app` },   // an old browser sends Referer only
      { host: 'cde-preview.vercel.app', origin: 'https://cde-preview.vercel.app' }, { host: 'localhost:3000', origin: 'http://localhost:3000' },
    ]) { calls.length = 0; await post({ ...h, 'user-agent': ua }, body); expect(writes()).toHaveLength(1); }
  });

  it("word tallies name one of the site's words", async () => {
    await post(BROWSER, { batch: [
      { e: 'ans_ok', i: 'cat' }, { e: 'ansm_no', i: 'dog@aud' }, { e: 'ansx', i: 'cat@dog' }, { e: 'l1n_ok', i: 'cat' }, { e: 'wfb', i: 'cat@hard' },
      { e: 'ans_ok', i: 'zzz1' }, { e: 'ansm_ok', i: 'zzz2@img' }, { e: 'ansx', i: 'cat@zzz3' }, { e: 'ansx', i: 'cat' }, { e: 'mm_mast', i: 'zzz4' },
      { e: 'op', i: 'loud_ok' }, // not a word tally: untouched
    ] });
    expect(writes().map((c) => `${c.values[0]}:${c.values[1]}`).sort()).toEqual(['ans_ok:cat', 'ansm_no:dog@aud', 'ansx:cat@dog', 'l1n_ok:cat', 'op:loud_ok', 'wfb:cat@hard']);
  });

  it('a tally stops at its daily ceiling, lower for an item a split test reads', async () => {
    await post(BROWSER, { batch: [{ e: 'quiz_start', i: 'audio' }, { e: 'kna', i: 'ok~1' }] });
    const [plain, arm] = writes();
    expect(plain.sql).toMatch(/LEAST\(cde_learn\.n \+ \?, \?\)/);
    expect(plain.values.at(-1)).toBe(mod.ITEM_DAY_MAX);
    expect(arm.values.at(-1)).toBe(mod.ARM_ITEM_DAY_MAX);
  });

  it('past the daily row ceiling no new tally is created, known ones still count, and the log says so', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    rowsToday = mod.DAY_ROWS_MAX;
    await post(BROWSER, { batch: [{ e: 'quiz_start', i: 'audio' }] });
    expect(writes()).toHaveLength(1);
    expect(writes()[0].sql).toMatch(/^\s*UPDATE/);
    expect(err.mock.calls.flat().join(' ')).toContain('day-rows-cap');
    await post(BROWSER, { batch: [{ e: 'quiz_start', i: 'word' }] }); // looked up once a minute, not per beacon
    expect(calls.filter((c) => /count\(\*\)::int AS rows/.test(c.sql))).toHaveLength(1);
  });
});
