import ArcadeIcon from './ArcadeIcon';
import spotlight from '../data/spotlight.json';
import { getWordById } from '../data/words';
import { t, gloss } from '../utils/i18n';
import { sendLearn } from '../utils/learnBeacon';

// "Today's picks" — one cold vocabulary word + one cold arcade game, chosen at
// build time by scripts/pick-spotlight.mjs (lowest-traffic non-graduated item
// per lane; see src/utils/spotlightPick.js). Routes the arrivals we already
// have to inventory they never reach, and the 'spot' beacon measures whether
// the spotlight actually moves the item. It redistributes traffic — it does
// not create any (game-kit PATTERNS §3c).
// onOpenWord(word): when given, the word card opens the word INSIDE the app
// (LearnMode, current interface language) instead of the static English
// /vocabulary/ page — a Hebrew/Spanish UI must never flip to English on tap.
export default function SpotlightCards({ lang = 'en', onOpenWord }) {
  const w = spotlight.word ? getWordById(spotlight.word.id) : null;
  const g = spotlight.game || null;
  if (!w && !g) return null;
  const wordGloss = w ? gloss(w, lang) : '';
  return (
    <section aria-label={t('spotlightTitle', lang)} data-testid="spotlight">
      <p className="f" style={{ fontSize: 20, margin: '4px 0 8px' }}>{t('spotlightTitle', lang)}</p>
      <div className="two">
        {w && (() => {
          const inner = (
            <>
              <img src={w.imageUrl} alt="" width="52" height="52" loading="lazy" decoding="async" className="object-cover" />
              <span><small>{t('spotlightWord', lang)}</small><b lang="en" dir="ltr">{w.word}</b>{wordGloss && <small>{wordGloss}</small>}</span>
            </>
          );
          return onOpenWord ? (
            <button
              type="button"
              onClick={() => { sendLearn('spot', 'w_' + w.id); onOpenWord(w); }}
              className="t col"
              data-spot="word"
            >
              {inner}
            </button>
          ) : (
            <a
              href={`/vocabulary/${w.category}/${w.id}/`}
              onClick={() => sendLearn('spot', 'w_' + w.id)}
              className="t col"
              data-spot="word"
            >
              {inner}
            </a>
          );
        })()}
        {g && (
          <a
            href={`/games/${g.id}/`}
            onClick={() => sendLearn('spot', 'g_' + g.id)}
            className="t col"
            data-spot="game"
          >
            <span className="p" style={{ background: '#c9efb8', color: '#18203a' }} aria-hidden="true"><ArcadeIcon id={g.id} className="w-full h-full p-1.5" /></span>
            <span><small>{t('spotlightGame', lang)}</small><b lang="en" dir="ltr">{g.name}</b><small className="play">{t('spotlightPlay', lang)}</small></span>
          </a>
        )}
      </div>
    </section>
  );
}
