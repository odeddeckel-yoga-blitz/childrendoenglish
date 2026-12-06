import { useState, useEffect, useCallback } from 'react';
import { createL1Tracker } from '../utils/l1Hint';
import { sendLearnBatch } from '../utils/learnBeacon';

// React wrapper over utils/l1Hint.js: one tracker per quiz (history snapshotted
// at mount), the hint for the current question, and one beacon batch of the
// l1h / l1n_* events when the quiz screen goes away (finish, quit or back). surface = the quiz (image | word | audio |
// listen | review | today) for the misshelp split's card count; the split's device funnel (mhd) and read (l1n_*~a,
// mhs~1) go after main's batches, in their own (counted devices only: utils/l1Hint.js).
export default function useL1Hint(wordProgress, lang, surface = null) {
  const [tracker] = useState(() => createL1Tracker(wordProgress, lang, surface));
  const [hint, setHint] = useState(null);

  useEffect(() => () => {
    const ev = tracker.events.splice(0);
    for (let k = 0; k < ev.length; k += 30) sendLearnBatch(ev.slice(k, k + 30));
    const fn = tracker.funnel.splice(0);
    if (fn.length) sendLearnBatch(fn);
    const rd = tracker.read.splice(0);
    for (let k = 0; k < rd.length; k += 30) sendLearnBatch(rd.slice(k, k + 30));
  }, [tracker]);

  const onResult = useCallback((word, correct, opts) => {
    const h = tracker.onResult(word, correct, opts);
    setHint(h);
    return h;
  }, [tracker]);
  const clearHint = useCallback(() => setHint(null), []);

  return { hint, onResult, clearHint };
}
