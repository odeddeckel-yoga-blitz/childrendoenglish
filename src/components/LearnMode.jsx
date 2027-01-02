import { useState, useMemo, useRef, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Search, Grid3X3, BookOpen, Volume2, ChevronLeft, ChevronRight } from 'lucide-react';
import { WORDS, CATEGORIES } from '../data/words';
import { filterByKnownLetters } from '../utils/letterFilter';
import { getImageUrl } from '../utils/images';
import { speakWord } from '../utils/sound';
import useWordSound from '../hooks/useWordSound';
import { t, isRTL, gloss } from '../utils/i18n';
import { isKnownCard } from '../utils/spaced-repetition';

export default function LearnMode({ stats, lang = 'en', canRead = true, words: customWords, knownLetters = null, onBack }) {
  const wordPool = customWords || filterByKnownLetters(WORDS, knownLetters);
  // A one-word custom pool (home spotlight) opens straight on the word card.
  const [view, setView] = useState(customWords && customWords.length === 1 ? 'detail' : 'grid'); // 'grid' | 'detail'
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [detailIndex, setDetailIndex] = useState(0);
  useWordSound(`${view}:${detailIndex}`);
  const [imgLoaded, setImgLoaded] = useState(false);
  const touchStart = useRef({ x: 0, y: 0 });

  const filtered = useMemo(() => wordPool.filter(w => {
    // A single letter means "words starting with this letter" (letter-of-the-week
    // practice); longer queries stay substring matches.
    const q = search.toLowerCase();
    const word = w.word.toLowerCase();
    const matchesSearch = !search || (q.length === 1 ? word.startsWith(q) : word.includes(q));
    const matchesCat = !selectedCategory || w.category === selectedCategory;
    return matchesSearch && matchesCat;
  }), [wordPool, search, selectedCategory]);

  // Reset detail index when filters change
  useEffect(() => { setDetailIndex(0); }, [search, selectedCategory]);

  const currentWord = filtered[detailIndex];

  const handleTouchStart = (e) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const rtl = isRTL(lang);

  const goPrev = () => {
    if (detailIndex > 0) { setDetailIndex(i => i - 1); setImgLoaded(false); }
  };
  const goNext = () => {
    if (detailIndex < filtered.length - 1) { setDetailIndex(i => i + 1); setImgLoaded(false); }
  };

  const handleTouchEnd = (e) => {
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx > 0) rtl ? goNext() : goPrev();
      else rtl ? goPrev() : goNext();
    }
  };

  // Mouse-drag swiping — touch events never fire on desktop, so the "swipe to
  // browse" promise needs a pointer equivalent. Drags suppress the click that
  // lands on whatever the cursor was released over.
  const mouseStart = useRef(null);
  const suppressClick = useRef(false);
  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault(); // no text selection / native image drag mid-swipe
    mouseStart.current = { x: e.clientX, y: e.clientY };
  };
  const handleMouseUp = (e) => {
    if (!mouseStart.current) return;
    const dx = e.clientX - mouseStart.current.x;
    const dy = e.clientY - mouseStart.current.y;
    mouseStart.current = null;
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) suppressClick.current = true;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx > 0) rtl ? goNext() : goPrev();
      else rtl ? goPrev() : goNext();
    }
  };
  const handleClickCapture = (e) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      e.preventDefault();
      e.stopPropagation();
    }
  };

  // Keyboard browsing in detail view (desktop): ←/→ move between words
  useEffect(() => {
    if (view !== 'detail') return undefined;
    const onKey = (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      if (e.key === 'ArrowRight') rtl ? goPrev() : goNext();
      else rtl ? goNext() : goPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Auto-TTS for pre-readers in detail view
  useEffect(() => {
    if (!canRead && view === 'detail' && currentWord) {
      const timer = setTimeout(() => speakWord(currentWord.word), 300);
      return () => clearTimeout(timer);
    }
  }, [canRead, view, detailIndex, currentWord]);

  // Scroll to last viewed word when returning to grid
  useEffect(() => {
    if (view === 'grid') {
      const el = document.querySelector(`[data-word-index="${detailIndex}"]`);
      if (el) el.scrollIntoView?.({ block: 'center' });
    }
  }, [view, detailIndex]);

  return (
    <div className="animate-fade-in space-y-4">
      {/* Sticky header + search + pills */}
      <div className="sticky top-0 z-10 bg-linear-to-b from-slate-50 to-slate-50/95 backdrop-blur-xs pb-2 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="p-2.5 rounded-xl hover:bg-slate-100 transition-colors" aria-label={t('backToMenu', lang)}>
              <ArrowLeft className="w-5 h-5 text-slate-600 dark:text-slate-300" />
            </button>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">{t('learnWords', lang)}</h2>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setView('grid')}
              className={`p-2 rounded-lg transition-colors ${view === 'grid' ? 'bg-blue-100 text-blue-600' : 'text-slate-400 hover:bg-slate-100'}`}
              aria-label={t('gridView', lang)}
            >
              <Grid3X3 className="w-5 h-5" />
            </button>
            <button
              onClick={() => setView('detail')}
              className={`p-2 rounded-lg transition-colors ${view === 'detail' ? 'bg-blue-100 text-blue-600' : 'text-slate-400 hover:bg-slate-100'}`}
              aria-label={t('detailView', lang)}
            >
              <BookOpen className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <label htmlFor="learn-search" className="sr-only">{t('searchLabel', lang)}</label>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            id="learn-search"
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={t('searchPlaceholder', lang)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/70 border border-slate-200
                       text-sm text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-hidden focus:ring-2
                       focus:ring-blue-400 transition-all"
          />
        </div>

        {/* Category pills */}
        <div className="flex flex-wrap gap-2 pb-1">
          <button
            onClick={() => setSelectedCategory(null)}
            aria-pressed={selectedCategory === null}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              !selectedCategory ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t('all', lang)}
          </button>
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat === selectedCategory ? null : cat)}
              aria-pressed={selectedCategory === cat}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
                selectedCategory === cat ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t(`cat_${cat}`, lang)}
            </button>
          ))}
        </div>
      </div>

      {/* Grid view */}
      {view === 'grid' && (
        <div className="grid grid-cols-3 gap-2">
          {filtered.map((word, i) => {
            const wp = stats?.wordProgress?.[word.id];
            const dotColor = !wp ? null : isKnownCard(wp) ? 'bg-emerald-500' : 'bg-amber-500';
            return (
              <button
                key={word.id}
                data-word-index={i}
                onClick={() => { setDetailIndex(i); setView('detail'); setImgLoaded(false); }}
                className="glass rounded-xl overflow-hidden hover:shadow-md active:scale-95 transition-all"
              >
                <div className="aspect-square bg-slate-100 relative">
                  <img
                    src={getImageUrl(word)}
                    alt=""
                    className="w-full h-full object-cover"
                    loading="lazy"
                    width={170}
                    height={170}
                  />
                  {dotColor && (
                    <span className={`absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full ${dotColor} ring-2 ring-white`} />
                  )}
                </div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 p-2 text-center truncate">
                  {word.word}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Detail view */}
      {view === 'detail' && currentWord && (
        <div
          className="space-y-4"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => { mouseStart.current = null; }}
          onClickCapture={handleClickCapture}
        >
          {/* Navigation */}
          <div className="flex items-center justify-between">
            <button
              onClick={goPrev}
              disabled={detailIndex === 0}
              className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-30 transition-colors"
              aria-label={t('previousWord', lang)}
            >
              <ChevronLeft className="w-5 h-5 text-slate-600 dark:text-slate-300 rtl:rotate-180" />
            </button>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setView('grid')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-100 text-blue-700 text-sm font-semibold hover:bg-blue-200 active:scale-95 transition-all"
              >
                <Grid3X3 className="w-4 h-4" />
                {t('backToList', lang)}
              </button>
              <span className="text-sm text-slate-500" dir="ltr">{detailIndex + 1} / {filtered.length}</span>
            </div>
            <button
              onClick={goNext}
              disabled={detailIndex === filtered.length - 1}
              className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-30 transition-colors"
              aria-label={t('nextWord', lang)}
            >
              <ChevronRight className="w-5 h-5 text-slate-600 dark:text-slate-300 rtl:rotate-180" />
            </button>
          </div>

          {/* Card */}
          <div className="glass rounded-2xl overflow-hidden">
            <div className="aspect-4/3 bg-slate-100 relative">
              {!imgLoaded && <div className="absolute inset-0 skeleton-pulse bg-slate-200" />}
              <img
                src={getImageUrl(currentWord)}
                alt={currentWord.definition}
                className={`w-full h-full object-cover transition-opacity cursor-pointer ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
                onLoad={() => setImgLoaded(true)}
                onClick={() => speakWord(currentWord.word)}
                loading="lazy"
                width={512}
                height={384}
              />
              <span className="absolute top-3 left-3 px-2 py-1 rounded-full bg-black/40 text-white text-xs font-semibold capitalize">
                {t(`cat_${currentWord.category}`, lang)}
              </span>
            </div>
            {/* English box */}
            <div className="bg-blue-50 dark:bg-blue-900/20 px-5 py-4 flex items-center justify-between">
              <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100">{currentWord.word}</h3>
              <button
                onClick={() => speakWord(currentWord.word)}
                className="p-2.5 rounded-full bg-blue-100 hover:bg-blue-200 dark:bg-blue-800/40 dark:hover:bg-blue-800/60 transition-colors"
                aria-label={t('pronounceWord', lang)}
              >
                <Volume2 className="w-5 h-5 text-blue-600" />
              </button>
            </div>
            {/* Hebrew box */}
            <div className="bg-slate-50 dark:bg-slate-800/50 px-5 py-4 border-y border-slate-200 dark:border-slate-700" dir={(lang === 'es') ? 'ltr' : 'rtl'}>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{gloss(currentWord, lang === 'en' ? 'he' : lang) || currentWord.hebrewTranslation}</p>
            </div>
            {/* Info box */}
            <div className="px-5 py-4 space-y-2">
              <p className="text-sm text-slate-500 font-mono" dir="ltr">{currentWord.phonetic}</p>
              <p className="text-slate-600 dark:text-slate-300" dir="ltr" lang="en">{currentWord.definition}</p>
              <p className="text-sm text-slate-500 italic" dir="ltr" lang="en">"{currentWord.exampleSentence}"</p>
            </div>
          </div>
          <p className="text-center text-xs text-slate-400"><span className="inline-flex items-center justify-center gap-1">{rtl && <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />}{t('swipeToBrowse', lang)}{!rtl && <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />}</span></p>
        </div>
      )}

      {filtered.length === 0 && (
        <div className="text-center py-12 space-y-3">
          <Search className="w-12 h-12 mx-auto text-slate-400" aria-hidden="true" />
          <p className="text-slate-500 font-medium">{t('noWordsFound', lang)}</p>
          <p className="text-sm text-slate-400">{t('tryDifferentSearch', lang)}</p>
        </div>
      )}
    </div>
  );
}
