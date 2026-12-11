import { useEffect, useRef, useState } from 'react';
import L1Hint from './L1Hint';
import { getImageUrl } from '../utils/images';
import { isRTL } from '../utils/i18n';
import { missHelpTreat } from '../utils/l1Hint';

// Miss help split by device (utils/visitorArm.js, salt 'misshelp', 12-06; from feat/arm-misshelp-1127 d29b5301).
//   control (arm 0 / uncounted): main's <L1Hint> with the same props, nothing else (the gloss after a repeat he/es miss).
//   treatment (arm 1): after EVERY miss, a card with the RIGHT answer's picture next to the word, while the quiz speaks
//   the word (each quiz already replays it after the child's own tap, through speakWord, silent when sound is off). On a
//   repeat miss under he/es the word line becomes "word = gloss" (the same hint, now the card's second layer). The
//   picture is the word's own licensed image (utils/images.js), no new art, empty alt (the word is next to it).
// Dark until MISSHELP_ARM_ON (utils/l1Hint.js): off → every device gets the control, and the arm is not read.
// Call sites pass word = the quiz word after a miss (else null) and hint = main's L1Hint prop.
export default function MissHelp({ word, hint, lang, help = missHelpTreat() }) {
  if (!help) return <L1Hint hint={hint} lang={lang} />;
  return <MissCard word={word} hint={hint} lang={lang} />;
}

// Placement: IN the flow under the options (where the skip button was), so it can never cover an answer; on a phone it
// can be below the fold, so it scrolls itself into view (the minimum needed). Owner 11-27: on a SMALL phone (viewport
// under SMALL_PHONE_H tall, e.g. 320x568) only from the 2nd miss in this quiz, or when it carries the L1 gloss (that is
// already a repeat miss of the word); a first miss there leaves the page where it is. The count lives in this component,
// which stays mounted for the whole quiz and renders nothing between misses. mt-8: the right answer's bounce-in
// overshoots ~1.25x (~21 px on a phone tile); the gap must stay clear of it. When the card had to scroll, the next
// question brings the view back to the question: its prompt ([data-quiz-prompt]) and all its options.
const OPTIONS = '[data-option], button[data-word]';
export const SMALL_PHONE_H = 700;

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

function MissCard({ word, hint, lang }) {
  const ref = useRef(null);
  const [imgFailed, setImgFailed] = useState(null); // the word id whose picture failed
  const misses = useRef({ n: 0, word: null }); // misses shown in this quiz; word = the one on screen now
  useEffect(() => {
    const el = ref.current;
    const m = misses.current;
    if (!word) { m.word = null; return undefined; }
    if (m.word !== word) { m.word = word; m.n += 1; }
    if (m.n < 2 && !hint && window.innerHeight < SMALL_PHONE_H) return undefined; // small phone, first miss: no scroll
    if (!el?.scrollIntoView) return undefined;
    const r = el.getBoundingClientRect();
    if (r.top >= 0 && r.bottom <= window.innerHeight) return undefined; // already on screen: no scroll, nothing to undo
    const behavior = motionOk() ? 'smooth' : 'auto';
    el.scrollIntoView({ block: 'nearest', behavior });
    return () => requestAnimationFrame(() => {
      const top = questionScrollTop();
      if (top != null) window.scrollTo({ top, behavior });
    });
  }, [word, hint]);
  if (!word) return null;
  return (
    <div
      ref={ref}
      data-testid="miss-help"
      data-word-id={word.id}
      dir={isRTL(lang) ? 'rtl' : 'ltr'}
      className="mt-8 flex items-center justify-center gap-3 rounded-2xl py-2 px-3 scroll-mb-4 bg-amber-50 text-amber-900 border-2 border-amber-300 dark:bg-amber-950 dark:text-amber-100 dark:border-amber-700 animate-fade-in"
    >
      {imgFailed !== word.id && (
        <img
          data-testid="miss-help-img"
          src={getImageUrl(word)}
          alt=""
          className="w-16 h-16 shrink-0 rounded-xl object-cover bg-white"
          width={256}
          height={256}
          onError={() => setImgFailed(word.id)}
        />
      )}
      {hint
        ? (
          <p data-testid="l1-hint" role="status" dir={isRTL(lang) ? 'rtl' : 'ltr'} className="text-xl font-bold">
            <bdi dir="ltr">{hint.word}</bdi> = <bdi>{hint.gloss}</bdi>
          </p>
        )
        : <p className="text-2xl font-black" data-testid="miss-help-word"><bdi dir="ltr">{word.word}</bdi></p>}
    </div>
  );
}
