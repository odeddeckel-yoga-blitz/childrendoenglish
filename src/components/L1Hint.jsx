import { useEffect, useRef } from 'react';
import { isRTL } from '../utils/i18n';

// "classroom = כיתה": the word's gloss in the interface language, shown after a
// repeat miss (utils/l1Hint.js). The English word is isolated LTR so a Hebrew
// line doesn't reorder it. It sits IN the flow under the options (where the
// skip button was), so it can never cover an answer; on a short phone it is
// below the fold, so it scrolls itself into view (the minimum needed). mt-8: the
// right answer's bounce-in overshoots ~1.25x (~21 px on a phone tile); the gap must
// stay clear of it. When the hint had to scroll, the next question brings the view
// back to the question: its prompt ([data-quiz-prompt]) and all its options.
const OPTIONS = '[data-option], button[data-word]';

function motionOk() {
  try { return !window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return true; }
}

// Top of the page if the question fits there; else the least scroll that shows the
// last option, never past the prompt's top.
function questionScrollTop() {
  const prompt = document.querySelector('[data-quiz-prompt]');
  const opts = [...document.querySelectorAll(OPTIONS)];
  if (!prompt || !opts.length) return null;
  const y = window.scrollY;
  const top = prompt.getBoundingClientRect().top + y;
  const bottom = Math.max(...opts.map((o) => o.getBoundingClientRect().bottom)) + y;
  if (bottom + 16 <= window.innerHeight) return 0;
  return Math.max(0, Math.min(bottom + 16 - window.innerHeight, top - 8));
}

export default function L1Hint({ hint, lang }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!hint || !el?.scrollIntoView) return undefined;
    const r = el.getBoundingClientRect();
    if (r.top >= 0 && r.bottom <= window.innerHeight) return undefined; // already on screen: no scroll, nothing to undo
    const behavior = motionOk() ? 'smooth' : 'auto';
    el.scrollIntoView({ block: 'nearest', behavior });
    return () => requestAnimationFrame(() => {
      const top = questionScrollTop();
      if (top != null) window.scrollTo({ top, behavior });
    });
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
