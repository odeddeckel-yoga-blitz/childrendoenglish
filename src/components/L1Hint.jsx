import { isRTL } from '../utils/i18n';

// "classroom = כיתה": the word's gloss in the interface language, shown after a
// repeat miss (utils/l1Hint.js). The English word is isolated LTR so a Hebrew
// line doesn't reorder it. Pinned to the bottom of the screen: below the option
// grid it fell under the fold on phones, and above it the grid would jump.
export default function L1Hint({ hint, lang }) {
  if (!hint) return null;
  return (
    <p
      data-testid="l1-hint"
      role="status"
      dir={isRTL(lang) ? 'rtl' : 'ltr'}
      style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.5rem)' }}
      className="fixed inset-x-4 z-40 mx-auto max-w-sm text-center text-2xl font-bold rounded-2xl py-3 px-4 shadow-xl bg-amber-50 text-amber-900 border-2 border-amber-300 dark:bg-amber-950 dark:text-amber-100 dark:border-amber-700 animate-fade-in"
    >
      <bdi dir="ltr">{hint.word}</bdi> = <bdi>{hint.gloss}</bdi>
    </p>
  );
}
