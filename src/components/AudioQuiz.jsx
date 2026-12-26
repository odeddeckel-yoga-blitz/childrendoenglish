import { useState, useEffect, useRef, useCallback } from 'react';
import { sendLearn } from '../utils/learnBeacon';
import { Volume2, RefreshCw, Turtle, Pointer } from 'lucide-react';
import useQuizState from '../hooks/useQuizState';
import useSoundFallback from '../hooks/useSoundFallback';
import QuizHeader from './QuizHeader';
import QuitModal from './QuitModal';
import MissHelp from './MissHelp';
import { PracticeQuestion, usePracticeLook } from './PracticeLook';
import QuizOptionGrid from './QuizOptionGrid';
import { speakWord, isTTSAvailable, isSlowAudio, setSlowAudio } from '../utils/sound';
import { t } from '../utils/i18n';

export default function AudioQuiz({ words, lang = 'en', wordProgress, soundEnabled, onToggleSound, onComplete, onAnswer, quitRef, firstQuiz = false }) {
  // A new player's FIRST question (11-07 read: en 71 first quizzes started → 32 answered Q1; this is the listening quiz,
  // so it needs sound on screen one). onb q1_audio_ok | q1_audio_blocked (autoplay refused) | q1_audio_none (no speech)
  // and q1_hear_tap (tapped the pulsing speaker) split "couldn't hear it" from "left anyway". Once per quiz.
  const q1Sent = useRef({});
  const q1 = useCallback((item) => { if (firstQuiz && !q1Sent.current[item]) { q1Sent.current[item] = true; sendLearn('onb', item); } }, [firstQuiz]);
  // …and how this child's tab arrived (land-beacon.js keeps the coarse class): q1_src_seo | ai | external | direct | internal.
  useEffect(() => {
    let src = '';
    try { src = sessionStorage.getItem('cde_src') || ''; } catch { /* storage blocked */ }
    q1('q1_src_' + (/^(seo|ai|external|direct|internal)$/.test(src) ? src : 'unknown'));
  }, [q1]);
  const [loadedImages, setLoadedImages] = useState(new Set());
  const [ttsUnavailableToast, setTtsUnavailableToast] = useState(false);

  const ttsOk = isTTSAvailable();

  const look = usePracticeLook();
  const quiz = useQuizState({
    words,
    mode: 'audio',
    lang,
    wordProgress,
    onComplete,
    onAnswer,
    quitRef,
    speakOnCorrect: false,
    speakDelay: 600,
  });

  // Reset loaded images when question changes
  const [prevIndex, setPrevIndex] = useState(0);
  // The auto-played word was blocked (e.g. iOS outside a tap): pulse the speaker.
  const [needTap, setNeedTap] = useState(false);
  const [slow, setSlow] = useState(isSlowAudio);
  // Every audio quiz (11-21): if the kid can't hear the word, show it (hooks/useSoundFallback.js has the triggers).
  // A first quiz already shows it, so it never reveals or counts there.
  const fb = useSoundFallback({
    qKey: `${quiz.currentIndex}:${quiz.currentWord?.id}`,
    answered: !!quiz.answered,
    soundOn: soundEnabled !== false,
    surface: 'aq',
    disabled: firstQuiz || !ttsOk,
  });
  const { onPlayed, onReplay } = fb;
  if (quiz.currentIndex !== prevIndex) {
    setPrevIndex(quiz.currentIndex);
    setLoadedImages(new Set());
    setNeedTap(false);
  }

  // Show one-time toast if TTS not available
  useEffect(() => {
    if (ttsOk === false) {
      q1('q1_audio_none'); // this effect runs at mount (question 1) and when TTS availability changes
      setTtsUnavailableToast(true);
      const timer = setTimeout(() => setTtsUnavailableToast(false), 4000);
      return () => clearTimeout(timer);
    }
  }, [ttsOk, q1]);

  // Auto-speak current word
  useEffect(() => {
    if (ttsOk && quiz.currentWord) {
      let live = true;
      const timer = setTimeout(() => {
        Promise.resolve(speakWord(quiz.currentWord.word)).then((played) => {
          if (played === null) return; // a newer word or a stop replaced it: nothing to report
          if (quiz.currentIndex === 0) q1(played === false ? 'q1_audio_blocked' : 'q1_audio_ok');
          if (!live) return;
          if (played === false) setNeedTap(true);
          onPlayed(played);
        });
      }, 300);
      return () => { live = false; clearTimeout(timer); };
    }
  }, [quiz.currentIndex, quiz.currentWord, ttsOk, q1, onPlayed]);

  if (!quiz.currentWord) return null;

  if (look) {
    const shown = !ttsOk || fb.revealed || quiz.answered || firstQuiz;
    return (
      <PracticeQuestion
        quiz={quiz} lang={lang} ttsOk={ttsOk} soundEnabled={soundEnabled} onToggleSound={onToggleSound} needTap={needTap}
        onHear={() => { if (needTap && quiz.currentIndex === 0) q1('q1_hear_tap'); setNeedTap(false); onReplay(); speakWord(quiz.currentWord.word); }}
        slow={slow} onSlow={() => { setSlowAudio(!slow); setSlow(!slow); onReplay(); speakWord(quiz.currentWord.word); }}
        word={shown ? quiz.currentWord.word : null} revealed={fb.revealed ? fb.reason : null}
        help={!ttsOk ? (ttsUnavailableToast ? t('audioUnavailable', lang) : null) : needTap ? t('tapToHearWord', lang) : fb.revealed ? t('cantHearWord', lang) : shown ? null : t('hearAgain', lang)}
        loadedImages={loadedImages} onImageLoad={(id) => setLoadedImages((prev) => new Set(prev).add(id))}
      />
    );
  }

  return (
    <div className="animate-fade-in space-y-4">
      {/* TTS unavailable toast */}
      {ttsUnavailableToast && (
        <div className="fixed top-4 left-4 right-4 z-50 animate-slide-up">
          <div className="glass rounded-xl p-3 text-center text-sm text-amber-700 border border-amber-200 max-w-md mx-auto">
            {t('audioUnavailable', lang)}
          </div>
        </div>
      )}

      <QuizHeader
        score={quiz.score}
        total={quiz.total}
        scoreTotal={quiz.scoreTotal}
        questionNum={quiz.questionNum}
        isRetry={quiz.isRetry}
        streak={quiz.streak}
        arcadeScore={quiz.arcadeScore}
        soundEnabled={soundEnabled}
        onToggleSound={onToggleSound}
        onQuit={quiz.openQuitConfirm}
        gradientColor="from-amber-500 to-amber-600"
        currentIndex={quiz.currentIndex}
        lang={lang}
      />

      {/* Speaker / fallback word display */}
      <div data-quiz-prompt className="text-center py-6 space-y-3 landscape:py-2">
        {ttsOk ? (
          <>
            <button
              onClick={() => { if (needTap && quiz.currentIndex === 0) q1('q1_hear_tap'); setNeedTap(false); onReplay(); speakWord(quiz.currentWord.word); }}
              data-need-tap={needTap ? '' : undefined}
              className={`mx-auto w-24 h-24 rounded-full bg-linear-to-br from-amber-400 to-amber-600
                         flex items-center justify-center shadow-lg hover:shadow-xl
                         active:scale-95 transition-all ${needTap ? 'animate-pulse ring-4 ring-amber-300' : ''}`}
              aria-label={t('hearAgain', lang)}
            >
              <Volume2 className="w-12 h-12 text-white" />
            </button>
            <p className="text-slate-400 text-sm flex items-center justify-center gap-2">
              {needTap
                ? <span className="font-bold text-amber-700 inline-flex items-center gap-1"><Pointer className="w-4 h-4" aria-hidden="true" /> {t('tapToHearWord', lang)}</span>
                : <><RefreshCw className="w-3 h-3" /> {t('hearAgain', lang)}</>}
            </p>
            {fb.revealed && (
              <div className="animate-fade-in space-y-1" data-testid="sound-fallback" data-reason={fb.reason}>
                <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">{t('cantHearWord', lang)}</p>
                <p className="text-3xl font-black text-slate-800 dark:text-slate-100" dir="ltr" data-testid="audio-word">{quiz.currentWord.word}</p>
              </div>
            )}
            {/* R2C9: slow playback toggle (0.75×), remembered on this device */}
            <button
              type="button"
              aria-pressed={slow}
              onClick={() => { setSlowAudio(!slow); setSlow(!slow); onReplay(); speakWord(quiz.currentWord.word); }}
              className={`mx-auto px-4 min-h-11 rounded-full border-2 text-sm font-bold ${slow ? 'bg-amber-100 border-amber-500 text-amber-800' : 'bg-white border-amber-200 text-amber-700'}`}
            >
              <Turtle className="w-4 h-4 inline -mt-0.5" aria-hidden="true" /> {t('slowAudio', lang)}
            </button>
            {/* A new player's first quiz also shows the word before the answer (11-20 read, since 11-07:
                first quizzes in this hidden-word mode lost ~26% before answering Q1 vs ~12% for the
                word-on-screen listen quiz; all players 151/227 = 67% vs 434/541 = 80% finished).
                A muted device reports "played" too, and then a hidden word is a dead end. */}
            {(quiz.answered || firstQuiz) && !fb.revealed && (
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 animate-fade-in" dir="ltr" data-testid="audio-word">{quiz.currentWord.word}</p>
            )}
          </>
        ) : (
          <>
            <h2 className="text-4xl font-black text-slate-800 dark:text-slate-100">{quiz.currentWord.word}</h2>
            <p className="text-slate-500 text-sm font-mono">{quiz.currentWord.phonetic}</p>
          </>
        )}
      </div>

      <QuizOptionGrid
        quiz={quiz}
        loadedImages={loadedImages}
        onImageLoad={(id) => setLoadedImages(prev => new Set(prev).add(id))}
        lang={lang}
      />

      <MissHelp word={quiz.answered === 'wrong' ? quiz.currentWord : null} hint={quiz.answered === 'wrong' ? quiz.l1Hint : null} lang={lang} />

      {!quiz.answered && (
        <button
          onClick={quiz.handleSkip}
          className="w-full text-center text-sm text-slate-400 hover:text-slate-600 transition-colors py-1"
        >
          {t('skipThisWord', lang)}
        </button>
      )}

      <div aria-live="polite" className="sr-only">{quiz.feedbackMessage}</div>

      {quiz.showQuitConfirm && (
        <QuitModal onContinue={quiz.closeQuitConfirm} onQuit={quiz.handleQuit} lang={lang} />
      )}
    </div>
  );
}
