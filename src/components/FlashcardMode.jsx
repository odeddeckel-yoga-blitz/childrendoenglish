import { useState, useRef, useCallback, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Volume2, Check, X as XIcon, Layers, RefreshCw } from 'lucide-react';
import { WORDS } from '../data/words';
import { filterByKnownLetters } from '../utils/letterFilter';
import { spacedRepetitionSort, updateWordSR } from '../utils/spaced-repetition';
import { getImageUrl } from '../utils/images';
import { speakWord } from '../utils/sound';
import useWordSound from '../hooks/useWordSound';
import { haptic } from '../utils/haptic';
import { t, gloss } from '../utils/i18n';

export default function FlashcardMode({ stats, lang = 'en', words: customWords, knownLetters = null, onUpdateStats, onBack, onComplete, onReach }) {
  const sorted = spacedRepetitionSort(customWords || filterByKnownLetters(WORDS, knownLetters), stats.wordProgress || {});
  const [cards] = useState(sorted);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [swipeOverlay, setSwipeOverlay] = useState(null); // 'know' | 'learning' | null
  const [known, setKnown] = useState(0);
  const [learning, setLearning] = useState(0);
  const [finished, setFinished] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const touchStart = useRef({ x: 0, y: 0 });
  const swiping = useRef(false);

  const currentCard = cards[currentIdx];

  // Ladder step 1 reach (c1..cN, then done): where in the deck kids leave.
  useEffect(() => {
    if (onReach && cards.length > 0) onReach(finished ? 'done' : `c${currentIdx + 1}`);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIdx, finished]);

  // A new card, and the end of the deck, stop the last card's word (11-07: a quick "Know it" left ~0.6 s of it over the next picture)
  useWordSound(finished ? 'end' : currentIdx);

  // The word is spoken each time the card flips to its word side, for readers too: a flashcard is where a child hears a new
  // word for the first time (speakWord follows the sound switch)
  useEffect(() => {
    if (flipped && currentCard) {
      const timer = setTimeout(() => speakWord(currentCard.word), 200);
      return () => clearTimeout(timer);
    }
  }, [flipped, currentCard]);

  const handleKnow = useCallback(() => {
    if (swiping.current || !currentCard) return;
    swiping.current = true;

    setSwipeOverlay('know');
    setKnown(k => k + 1);
    haptic('success');

    // Update SR
    onUpdateStats(prev => ({
      ...prev,
      wordProgress: updateWordSR(prev.wordProgress || {}, currentCard.id, true, { firstTry: false }), // self-report, not a check: no known-day
    }));

    setTimeout(() => {
      setSwipeOverlay(null);
      setFlipped(false);
      setImgLoaded(false);
      if (currentIdx + 1 >= cards.length) {
        setFinished(true);
      } else {
        setCurrentIdx(i => i + 1);
      }
      swiping.current = false;
    }, 400);
  }, [currentCard, currentIdx, cards.length, onUpdateStats]);

  const handleLearning = useCallback(() => {
    if (swiping.current || !currentCard) return;
    swiping.current = true;

    setSwipeOverlay('learning');
    setLearning(l => l + 1);
    haptic('error');

    onUpdateStats(prev => ({
      ...prev,
      wordProgress: updateWordSR(prev.wordProgress || {}, currentCard.id, false),
    }));

    setTimeout(() => {
      setSwipeOverlay(null);
      setFlipped(false);
      setImgLoaded(false);
      if (currentIdx + 1 >= cards.length) {
        setFinished(true);
      } else {
        setCurrentIdx(i => i + 1);
      }
      swiping.current = false;
    }, 400);
  }, [currentCard, currentIdx, cards.length, onUpdateStats]);

  const handleTouchStart = (e) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = (e) => {
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx > 0) handleKnow();
      else handleLearning();
    }
  };

  // Mouse-drag swiping for desktop — touch events never fire there. A drag
  // must not fall through as a click, or the next card appears pre-flipped.
  const mouseStart = useRef(null);
  const suppressClick = useRef(false);
  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault(); // no text selection mid-drag
    mouseStart.current = { x: e.clientX, y: e.clientY };
  };
  const handleMouseUp = (e) => {
    if (!mouseStart.current) return;
    const dx = e.clientX - mouseStart.current.x;
    const dy = e.clientY - mouseStart.current.y;
    mouseStart.current = null;
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) suppressClick.current = true;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx > 0) handleKnow();
      else handleLearning();
    }
  };
  const handleClickCapture = (e) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      e.preventDefault();
      e.stopPropagation();
    }
  };

  if (finished || cards.length === 0) {
    return (
      <div className="animate-fade-in space-y-6 text-center">
        <div className="glass rounded-3xl p-8 space-y-4">
          <Layers className="w-14 h-14 mx-auto text-blue-500" aria-hidden="true" />
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
            {cards.length === 0 ? t('noCardsToReview', lang) : t('sessionComplete', lang)}
          </h2>
          {cards.length > 0 && (
            <div className="flex justify-center gap-6">
              <div className="text-center">
                <p className="text-3xl font-black text-emerald-600">{known}</p>
                <p className="text-xs text-slate-500">{t('knowIt', lang)}</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-black text-amber-600">{learning}</p>
                <p className="text-xs text-slate-500">{t('stillLearning', lang)}</p>
              </div>
            </div>
          )}
        </div>
        {onComplete && cards.length > 0 && (
          <button
            onClick={onComplete}
            data-kdm-primary=""
            className="w-full py-3.5 px-6 bg-blue-600 text-white rounded-xl font-black text-lg
                       hover:bg-blue-700 active:scale-95 transition-all shadow-md"
          >
            {t('continue', lang)} <ArrowRight className="w-5 h-5 inline -mt-0.5 rtl:-scale-x-100" aria-hidden="true" />
          </button>
        )}
        <button
          onClick={onBack}
          className={onComplete && cards.length > 0
            ? 'w-full py-2 text-sm text-slate-400 hover:text-slate-600'
            : 'w-full py-3 px-6 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 active:scale-95 transition-all'}
        >
          {t('backToMenuBtn', lang)}
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="p-2.5 rounded-xl hover:bg-slate-100 transition-colors" aria-label={t('backToMenu', lang)}>
          <ArrowLeft className="w-5 h-5 text-slate-600 dark:text-slate-300" />
        </button>
        <span className="text-sm text-slate-500" dir="ltr">{currentIdx + 1} / {cards.length}</span>
        <div className="flex gap-3 text-sm">
          <span className="text-emerald-600 font-semibold">{known} <Check className="w-4 h-4 inline -mt-0.5" aria-hidden="true" /></span>
          <span className="text-amber-600 font-semibold">{learning} <XIcon className="w-4 h-4 inline -mt-0.5" aria-hidden="true" /></span>
        </div>
      </div>

      {/* Progress */}
      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden" role="progressbar" aria-valuenow={currentIdx} aria-valuemin={0} aria-valuemax={cards.length} aria-label={t('flashcardProgress', lang)}>
        <div
          className="h-full bg-blue-500 rounded-full transition-all duration-300"
          style={{ width: `${((currentIdx) / cards.length) * 100}%` }}
        />
      </div>

      {/* Flashcard */}
      <div
        className="flashcard-container"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => { mouseStart.current = null; }}
        onClickCapture={handleClickCapture}
      >
        <div
          role="button"
          tabIndex={0}
          className={`flashcard-inner relative w-full cursor-pointer text-left ${flipped ? 'flipped' : ''}`}
          onClick={() => setFlipped(f => !f)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setFlipped(f => !f); }
            else if (e.key === 'ArrowRight') { e.preventDefault(); handleKnow(); }
            else if (e.key === 'ArrowLeft') { e.preventDefault(); handleLearning(); }
          }}
          style={{ minHeight: '380px' }}
          aria-label={flipped ? t('flipToFront', lang) : t('flipToBack', lang)}
        >
          {/* Front */}
          <div className="flashcard-front absolute inset-0">
            <div className="glass rounded-2xl overflow-hidden h-full flex flex-col">
              <div className="flex-1 min-h-0 bg-slate-100 relative">
                {!imgLoaded && <div className="absolute inset-0 skeleton-pulse bg-slate-200" />}
                <img
                  src={getImageUrl(currentCard)}
                  alt={currentCard.definition}
                  className={`w-full h-full object-contain transition-opacity ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
                  onLoad={() => setImgLoaded(true)}
                  loading="lazy"
                  width={512}
                  height={512}
                />
                <span className="absolute top-3 left-3 px-2 py-1 rounded-full bg-black/40 text-white text-xs font-semibold capitalize">
                  {t(`cat_${currentCard.category}`, lang)}
                </span>
              </div>
              <div className="p-4 text-center shrink-0">
                <p className="text-slate-400 text-sm">{t('tapToFlip', lang)}</p>
              </div>
            </div>
          </div>

          {/* Back */}
          <div className="flashcard-back absolute inset-0" aria-hidden={!flipped} aria-live="polite">
            <div className="glass rounded-2xl p-6 h-full flex flex-col justify-center space-y-4">
              <div className="flex items-center justify-center gap-3">
                <h3 className="text-3xl font-black text-slate-800 dark:text-slate-100">{currentCard.word}</h3>
                <button
                  onClick={(e) => { e.stopPropagation(); speakWord(currentCard.word); }}
                  tabIndex={flipped ? 0 : -1}
                  className="p-2 rounded-full bg-blue-50 hover:bg-blue-100 transition-colors"
                  aria-label={t('pronounceWord', lang)}
                >
                  <Volume2 className="w-5 h-5 text-blue-600" />
                </button>
              </div>
              <p className="text-center text-slate-500 font-mono text-sm" dir="ltr">{currentCard.phonetic}</p>
              <p className="text-center text-slate-600 dark:text-slate-300" dir="ltr" lang="en">{currentCard.definition}</p>
              <p className="text-center text-sm text-slate-500 italic" dir="ltr" lang="en">"{currentCard.exampleSentence}"</p>
              {/* Translation in the player's own language only; an English-interface player gets none (owner 11-03). */}
              {lang !== 'en' && (
                <div className="pt-3 border-t border-slate-200">
                  <p className="text-xl text-center font-semibold text-blue-600" dir={(lang === 'es') ? 'ltr' : 'rtl'}>
                    {gloss(currentCard, lang) || currentCard.hebrewTranslation}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Swipe overlay */}
        {swipeOverlay && (
          <div className={`absolute inset-0 rounded-2xl flex items-center justify-center text-4xl font-black
                          ${swipeOverlay === 'know' ? 'bg-emerald-400/30 text-emerald-600' : 'bg-amber-400/30 text-amber-600'}`}>
            {swipeOverlay === 'know'
              ? <span className="inline-flex items-center gap-2"><Check className="w-9 h-9" aria-hidden="true" /> {t('knowIt', lang)}</span>
              : <span className="inline-flex items-center gap-2"><XIcon className="w-9 h-9" aria-hidden="true" /> {t('stillLearning', lang)}</span>}
          </div>
        )}
      </div>

      {/* Front: a real button, not only the grey "Tap to flip" — kids who didn't think to tap the
          photo left at card 1 (en 9 → 2 reached card 2, 10-27..11-02). */}
      {!flipped && (
        <button
          onClick={() => setFlipped(true)}
          data-kdm-primary=""
          className="w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-lg
                     hover:bg-blue-700 active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-5 h-5" aria-hidden="true" /> {t('showWord', lang)}
        </button>
      )}

      {/* Buttons — only visible after flipping */}
      {flipped && (
        <>
          <div className="flex gap-3">
            <button
              onClick={handleLearning}
              className="flex-1 py-3 rounded-xl border-2 border-amber-400 text-amber-600 font-semibold
                         hover:bg-amber-50 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <XIcon className="w-5 h-5" /> {t('stillLearning', lang)}
            </button>
            <button
              onClick={handleKnow}
              className="flex-1 py-3 rounded-xl bg-emerald-500 text-white font-semibold
                         hover:bg-emerald-600 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <Check className="w-5 h-5" /> {t('knowIt', lang)}
            </button>
          </div>
          <p className="text-center text-xs text-slate-400">{t('swipeHint', lang)}</p>
        </>
      )}
    </div>
  );
}
