import { useEffect, useRef } from 'react';
import { isRTL } from '../utils/i18n';

// "classroom = כיתה": the word's gloss in the interface language, shown after a
// repeat miss (utils/l1Hint.js). The English word is isolated LTR so a Hebrew
// line doesn't reorder it. It sits IN the flow under the options (where the
// skip button was), so it can never cover an answer; on a short phone it is
// below the fold, so it scrolls itself into view (the minimum needed). mt-8: the
// right answer's bounce-in overshoots ~1.25x (~21 px on a phone tile); the gap must
// stay clear of it.
export default function L1Hint({ hint, lang }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!hint || !ref.current?.scrollIntoView) return;
    let smooth = true;
    try { smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* old browser */ }
    ref.current.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' });
  }, [hint]);
  if (!hint) return null;
  return (
    <p
      ref={ref}
      data-testid="l1-hint"
      role="status"
      dir={isRTL(lang) ? 'rtl' : 'ltr'}
      className="mt-8 text-center text-xl font-bold rounded-2xl py-2 px-4 scroll-mb-4 bg-amber-50 text-amber-900 border-2 border-amber-300 dark:bg-amber-950 dark:text-amber-100 dark:border-amber-700 animate-fade-in"
    >
      <bdi dir="ltr">{hint.word}</bdi> = <bdi>{hint.gloss}</bdi>
    </p>
  );
}
