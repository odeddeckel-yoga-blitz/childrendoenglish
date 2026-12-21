// Pure logic of scripts/data-silence.mjs (kept apart so a test can feed it rows).
// rows: [{day:'YYYY-MM-DD Dy', dow, loads, gopen, quiz}] oldest first, one per day.
// lastN: how many of the most recent days to flag. The daily run uses 1 (yesterday): a dip is reported once, on the run
// after it happened. It used to flag the last 7 days, so each dip was re-reported by 7 daily runs (12-03..12-21 "found"
// every day for the same two dips, A2170). `--days=7` is the catch-up form after a missed run.
const med = (xs) => { const t = [...xs].sort((a, b) => a - b); return t.length ? t[Math.floor(t.length / 2)] : 0; };

export function silenceFlags(r, lastN = 1) {
  const burst = new Set(r.filter((x) => ['loads', 'quiz'].some((k) => x[k] > 4 * Math.max(1, med(r.map((y) => y[k]))))).map((x) => x.day));
  const flags = [];
  for (let i = Math.max(0, r.length - lastN); i < r.length; i++) {
    const prev = r.slice(0, i).filter((x) => x.dow === r[i].dow && !burst.has(x.day));
    for (const k of ['loads', 'gopen', 'quiz']) {
      if (r[i][k] === 0) flags.push(`${r[i].day} ${k}=0`);
      const base = prev.length ? prev.reduce((a, x) => a + x[k], 0) / prev.length : null;
      if (base && base >= 10 && r[i][k] < 0.5 * base) flags.push(`${r[i].day} ${k} ${r[i][k]} vs ${base.toFixed(0)} on earlier ${r[i].day.slice(-3)}s (−${Math.round(100 - (100 * r[i][k]) / base)}%)`);
    }
  }
  return { flags, burst };
}
