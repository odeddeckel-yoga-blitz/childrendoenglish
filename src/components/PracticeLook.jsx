/** The look of "Learn words" (/app?practice=…, opened from the hub): cream page, navy ink, sticker pictures, one main button
 *  (owner 12-25). Only look and layout: the questions, the answers, the word memory and the counting are the app's own
 *  (AudioQuiz, ListenMatchQuiz, useQuizState, ResultScreen pass everything in). The rest of the app keeps its look: every rule
 *  is under html.practice-look (src/practice.css), which App.jsx sets only while a practice round is on screen. */
import { createContext, useContext, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import QuizOptionGrid from './QuizOptionGrid';
import QuitModal from './QuitModal';
import Slots from './Slots';
import { getImageUrl } from '../utils/images';
import { getWordById } from '../data/words';
import { t } from '../utils/i18n';

export const PracticeLookContext = createContext(false);
export const usePracticeLook = () => useContext(PracticeLookContext);

/** The hub's own loudspeaker (scripts/hub/art.mjs `sound`), filled so a child sees it from afar. */
export function Speaker({ off = false }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <path d="M12 38H30L54 18V82L30 62H12Z" fill="currentColor" />
      {off ? <path d="M68 38 90 62M90 38 68 62" /> : <path d="M66 36Q76 50 66 64M78 26Q94 50 78 74" />}
    </svg>
  );
}

const Star = ({ on }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={on ? 'pl-star on' : 'pl-star'}>
    <path d="M12 2.6 14.9 8.8 21.6 9.6 16.7 14.3 18 21 12 17.7 6 21 7.3 14.3 2.4 9.6 9.1 8.8Z" strokeLinejoin="round" />
  </svg>
);

/** One question. word: the word to show under the button, or null while it is still to be heard. help: one line under it. */
export function PracticeQuestion({ quiz, lang, ttsOk, needTap = false, onHear, slow = null, onSlow, word, help, soundEnabled, onToggleSound, loadedImages, onImageLoad, revealed = null }) {
  const missed = quiz.answered === 'wrong';
  const hint = missed ? quiz.l1Hint : null;
  return (
    <div className="pl-q">
      <div className="pl-top">
        <button type="button" onClick={quiz.openQuitConfirm} aria-label={t('quitQuiz', lang)}><X aria-hidden="true" strokeWidth={3} /></button>
        <div className="pl-steps" role="progressbar" aria-valuenow={quiz.currentIndex} aria-valuemin={0} aria-valuemax={quiz.total} aria-label={t('quizProgress', lang)}>
          {Array.from({ length: quiz.total }, (_, i) => <i key={i} className={i < quiz.currentIndex ? 'done' : i === quiz.currentIndex ? 'now' : ''} />)}
        </div>
        <button type="button" onClick={onToggleSound} aria-label={soundEnabled ? t('muteSound', lang) : t('enableSound', lang)}><Speaker off={!soundEnabled} /></button>
      </div>
      <div className="pl-mid">
        <div className="pl-ask" data-quiz-prompt data-reason={revealed || undefined} data-testid={revealed ? 'sound-fallback' : undefined}>
          {ttsOk && (
            <button type="button" className="pl-hear" onClick={onHear} data-need-tap={needTap ? '' : undefined} aria-label={t('hearAgain', lang)}><Speaker /></button>
          )}
          <div className="pl-word">
            {word && <h2 dir="ltr" lang="en" data-testid="audio-word">{word}</h2>}
            {help && <p>{help}</p>}
          </div>
          {onSlow && ttsOk && (
            <button type="button" className="pl-slow" aria-pressed={slow} onClick={onSlow}>{t('slowAudio', lang)}</button>
          )}
        </div>
        <QuizOptionGrid quiz={quiz} loadedImages={loadedImages} onImageLoad={onImageLoad} lang={lang} />
        <div className="pl-foot" role="status">
          {missed ? (
            <p data-testid="miss-help" data-word-id={quiz.currentWord.id}>
              {hint
                ? <span data-testid="l1-hint"><bdi dir="ltr">{hint.word}</bdi> = <bdi>{hint.gloss}</bdi></span>
                : <Slots text={t('practiceMiss', lang)} vals={{ word: quiz.currentWord.word }} />}
            </p>
          ) : !quiz.answered && <button type="button" onClick={quiz.handleSkip}>{t('skipThisWord', lang)}</button>}
        </div>
      </div>
      {/* a miss is read out from the line above (role=status) */}
      <div aria-live="polite" className="sr-only">{missed ? '' : quiz.feedbackMessage}</div>
      {quiz.showQuitConfirm && <QuitModal onContinue={quiz.closeQuitConfirm} onQuit={quiz.handleQuit} lang={lang} />}
    </div>
  );
}

/** The end of five questions: how it went, the five words (the ones to look at again first), one main button,
 *  at most three small ones, and all the games as a plain link. Whole at 320 x 568 (e2e/hub.spec.js). */
export function PracticeResult({ results, lang, headline, primary, retry, more, gamesHref, allHref }) {
  const { score, total, answers = [] } = results;
  const list = [...answers].sort((a, b) => a.correct - b.correct).map((a) => ({ ...a, w: getWordById(a.wordId) })).filter((a) => a.w);
  const missed = list.some((a) => !a.correct);
  return (
    <div className="pl-end">
      <h1>{headline}</h1>
      {total > 0 && (
        <>
          <div className="pl-stars">{Array.from({ length: Math.min(total, 10) }, (_, i) => <Star key={i} on={i < score} />)}</div>
          <p><bdi dir="ltr">{score} / {total}</bdi></p>
        </>
      )}
      {list.length > 0 && (
        <ul className="pl-words">
          {list.map(({ w, correct }) => (
            <li key={w.id} className={correct ? '' : 'again'}>
              <img src={getImageUrl(w)} alt="" width="256" height="256" />
              <b dir="ltr" lang="en">{w.word}</b>
            </li>
          ))}
        </ul>
      )}
      {missed && <p className="pl-note">{t('practiceAgainNote', lang)}</p>}
      <button type="button" className="pl-main" data-kdm-primary="" onClick={primary.onClick}>{primary.label}</button>
      <div className="pl-more">
        {retry && <button type="button" onClick={retry}>{t('retrySameWords', lang)}</button>}
        {more && <button type="button" onClick={more}>{t('practiceMore', lang)}</button>}
        <a href={gamesHref} data-testid="practice-games">{t('practiceGames', lang)}</a>
      </div>
      {allHref !== gamesHref && <a className="pl-all" href={allHref}>{t('practiceAll', lang)}</a>}
    </div>
  );
}

export function PracticeLoading({ progress, lang, failed, onRetry, onCancel }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => { setSlow(false); const id = setTimeout(() => setSlow(true), 12000); return () => clearTimeout(id); }, [progress]);
  return (
    <div className="pl-load" role={failed ? 'alert' : undefined}>
      {!failed && (
        <div className="pl-bar" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label={t('loadingQuiz', lang)}>
          <i style={{ width: `${Math.max(8, progress)}%` }} />
        </div>
      )}
      <p>{t(failed ? 'photosFailed' : slow ? 'takingLonger' : 'preparingQuiz', lang)}</p>
      {(failed || slow) && (
        <>
          {onRetry && <button type="button" className="pl-main" onClick={onRetry}>{t('retry', lang)}</button>}
          <div className="pl-more">{onCancel && <button type="button" onClick={onCancel}>{t('backToMenuBtn', lang)}</button>}</div>
        </>
      )}
    </div>
  );
}
