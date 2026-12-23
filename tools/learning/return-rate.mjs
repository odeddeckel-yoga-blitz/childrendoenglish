// B1b site D1 / D7 (12-12): fr ÷ h1, lagged so every cohort counted has had its full window (read-only, no DB here).
// Rows: { day: 'YYYY-MM-DD' (server day), item: 'h1' | 'fr1' | 'fr2-7' | 'fr8-30', n } from cde_learn ev = 'vis'.
// h1 is tallied on a browser's first-seen day, fr on its FIRST return day, so:
//   D1 = fr1 on days [A+1, B+1] ÷ h1 on [A, B], B = today − 2 (the day after B is complete). Exact: fr1 = gap 1.
//   D7 = (fr1 on [A+1, B+1] + fr2-7 on [A+2, B+7]) ÷ h1 on [A, B], B = today − 8. fr2-7 at the left edge can come
//        from h1 days just before A (a slight over-count when A is less than 7 days after the first h1).
// Server days are UTC and the beacon's buckets are local days: a return near midnight can shift a day (noise).
const DAY = 86400000;
const addDays = (ymd, k) => new Date(Date.parse(`${ymd}T00:00:00Z`) + k * DAY).toISOString().slice(0, 10);

/** { d1: { h1, ret, rate, from, to }, d7: { … } }; rate null when no h1 in the window. `today` = the server's current day. */
export function returnRates(rows, { today, days = 28 }) {
  const sum = (item, from, to) => rows.reduce((a, r) => a + (r.item === item && r.day >= from && r.day <= to ? Number(r.n) || 0 : 0), 0);
  const A = addDays(today, -days);
  const cohort = (lag, retItems) => {
    const B = addDays(today, -lag);
    if (B < A) return { h1: 0, ret: 0, rate: null, from: A, to: B };
    const h1 = sum('h1', A, B);
    const ret = retItems.reduce((a, [item, lo, hi]) => a + sum(item, addDays(A, lo), addDays(B, hi)), 0);
    return { h1, ret, rate: h1 > 0 ? ret / h1 : null, from: A, to: B };
  };
  return {
    d1: cohort(2, [['fr1', 1, 1]]),
    d7: cohort(8, [['fr1', 1, 1], ['fr2-7', 2, 7]]),
  };
}

/** One printable line for the optimizer. */
export function returnRateLine({ d1, d7 }) {
  const f = (c) => (c.rate === null ? `n/a (no h1 ${c.from}..${c.to})` : `${(100 * c.rate).toFixed(1)}% (${c.ret}/${c.h1}, h1 days ${c.from}..${c.to})`);
  return `D1 ${f(d1)} · D7 ${f(d7)}`;
}

// One browser-day = one of these six buckets. h1 and fr* (since 12-12) are extra marks on the same day: counting them
// too made returning visitors look too many (12-21: 36.8% instead of 22%).
export const VIS_DAY = ['new', 'r1', 'r2-7', 'r8-30', 'r31p', 'rpre'];
export function visDaySummary(rows) {
  const by = Object.fromEntries(VIS_DAY.map((b) => [b, 0]));
  for (const r of rows) if (r.item in by) by[r.item] += r.n;
  const total = VIS_DAY.reduce((a, b) => a + by[b], 0);
  return { by, total, returning: total - by.new };
}
