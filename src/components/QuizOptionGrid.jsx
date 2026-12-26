import { useState, useEffect, useRef } from 'react';
import { Check, X as XIcon } from 'lucide-react';
import { getImageUrl } from '../utils/images';
import { t } from '../utils/i18n';

const PLACEHOLDER_COLORS = ['bg-blue-200', 'bg-emerald-200', 'bg-amber-200', 'bg-purple-200'];

// An image request can hang forever without firing onLoad OR onError (flaky
// network, stale service-worker limbo) — leaving a kid staring at a blank
// skeleton card they cannot answer (user-reported, Sep 2026). After this
// timeout, still-unloaded cards flip to the word-text fallback so the round
// is always playable.
const IMAGE_STALL_MS = 7000;

// One grid per question and option set. The key matters twice (12-22): a picture that two questions in a row share kept
// its <img>, which never fires onLoad again, so the card stayed blank; and the stall timer below was armed before the
// question's options were set, so it watched the previous question's cards and never the ones on screen.
export default function QuizOptionGrid(props) {
  const { currentWord, options } = props.quiz;
  return <Grid key={`${currentWord?.id}:${options.map((o) => o.id).join()}`} {...props} />;
}

function Grid({ quiz, loadedImages, onImageLoad, lang }) {
  const [failedImages, setFailedImages] = useState(new Set());

  // Ref mirror so the stall timer reads the CURRENT loaded set when it fires
  // (a closure over the prop would see a stale Set and falsely fail cards that
  // loaded after the timer was armed).
  const loadedRef = useRef(loadedImages);
  loadedRef.current = loadedImages;

  useEffect(() => {
    const optionIds = quiz.options.map((o) => o.id);
    const timer = setTimeout(() => {
      setFailedImages((prev) => {
        const next = new Set(prev);
        for (const id of optionIds) {
          if (!loadedRef.current.has(id)) next.add(id);
        }
        return next;
      });
    }, IMAGE_STALL_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div data-quiz-grid="" className="grid grid-cols-2 gap-3 landscape:gap-2 landscape:max-w-sm landscape:mx-auto">
      {quiz.options.map((option, idx) => {
        const isSelected = quiz.selectedAnswer === option.id;
        const isCorrect = option.id === quiz.currentWord.id;
        const isLoaded = loadedImages.has(option.id);
        const isFailed = failedImages.has(option.id);

        let borderClass = 'border-2 border-transparent ';
        if (quiz.answered) {
          if (isCorrect) borderClass = 'border-4 border-emerald-400 ';
          else if (isSelected && !isCorrect) borderClass = 'border-4 border-rose-400 ';
          else borderClass = 'opacity-50 border-2 border-transparent ';
        }

        return (
          <button
            key={option.id}
            data-option={option.id}
            data-state={!quiz.answered ? undefined : isCorrect ? 'right' : isSelected ? 'wrong' : 'dim'}
            onClick={() => quiz.handleAnswer(option)}
            disabled={!!quiz.answered}
            aria-label={quiz.answered && (isCorrect || isSelected)
              ? `${option.word}: ${t(isCorrect ? 'correct' : 'wrong', lang)}`
              : option.word}
            className={`relative aspect-square rounded-2xl overflow-hidden bg-slate-100
                       transition-all ${borderClass} ${
                         !quiz.answered ? 'hover:shadow-lg active:scale-95' : ''
                       } ${quiz.answered && isCorrect ? 'animate-bounce-in' : ''}
                       ${quiz.answered && isSelected && !isCorrect ? 'animate-shake' : ''}`}
          >
            {!isLoaded && !isFailed && (
              <div className="absolute inset-0 skeleton-pulse bg-slate-200" />
            )}
            {isFailed ? (
              <div className={`absolute inset-0 ${PLACEHOLDER_COLORS[idx % 4]} flex items-center justify-center`}>
                <span className="text-2xl font-bold text-slate-700 dark:text-slate-200 text-center px-2">{option.word}</span>
              </div>
            ) : (
              <img
                src={getImageUrl(option)}
                alt=""
                className={`w-full h-full object-cover transition-opacity ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
                onLoad={() => onImageLoad(option.id)}
                onError={(e) => {
                  // Retry once with cache-bust before falling back
                  if (!e.target.dataset.retried) {
                    e.target.dataset.retried = '1';
                    e.target.src = getImageUrl(option) + '?r=' + Date.now();
                  } else {
                    setFailedImages(prev => new Set(prev).add(option.id));
                  }
                }}
                width={256}
                height={256}
              />
            )}
            {quiz.answered && isCorrect && (
              <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
                <span className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg">
                  <Check className="w-6 h-6 text-white" />
                </span>
              </span>
            )}
            {quiz.answered && isSelected && !isCorrect && (
              <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
                <span className="w-10 h-10 rounded-full bg-rose-500 flex items-center justify-center shadow-lg">
                  <XIcon className="w-6 h-6 text-white" />
                </span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
