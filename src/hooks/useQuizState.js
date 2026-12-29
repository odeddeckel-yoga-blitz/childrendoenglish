import { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import { getDistractors } from '../data/words';
import { fisherYatesShuffle } from '../utils/shuffle';
import { playSound, speakWord, whenWordAudioDone } from '../utils/sound';
import useWordSound from './useWordSound';
import { haptic } from '../utils/haptic';
import { t } from '../utils/i18n';
import { analytics } from '../utils/analytics';
import { computeGain, FAST_ANSWER_MS } from '../utils/arcade';
import { initQueue, scheduleReask } from '../utils/reask';
import { HINT_EXTRA_MS } from '../utils/l1Hint';

export const CORRECT_PAUSE_MS = 1200;
export const MISS_PAUSE_MS = 2500;
import useL1Hint from './useL1Hint';

export default function useQuizState({ words, mode, lang = 'en', wordProgress, onComplete, onAnswer, quitRef = null, speakOnCorrect = true, speakDelay = 0 }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  // Arcade combo scoring (kidsdomath crossover). Accumulators live in a ref so
  // the completion payload always sees the final values (no stale closures);
  // arcadeScore state mirrors ref.score for display.
  const [arcadeScore, setArcadeScore] = useState(0);
  const arcadeRef = useRef({ score: 0, bestStreak: 0, fastAnswers: 0 });
  const questionShownAt = useRef(Date.now());
  const [answered, setAnswered] = useState(null); // null | 'correct' | 'wrong'
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [options, setOptions] = useState([]);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const feedbackTimeout = useRef(null);
  const { sayLater } = useWordSound(currentIndex); // the word stops when the question changes or the quiz closes
  const advanceToken = useRef(0); // bumped by quit/unmount so a pending advance (waiting on the word) is dropped
  // Advance after the feedback beat, but never while the replayed word is still playing (cap 1.8 s more).
  // A first-language hint (repeat miss, utils/l1Hint.js) gets extra time to be read.
  // A miss gets MISS_PAUSE_MS (A813, owner 12-02) so the kid can see the right answer before the next question.
  const advanceLater = useCallback((go, extraMs = 0, baseMs = CORRECT_PAUSE_MS) => {
    const tok = ++advanceToken.current;
    feedbackTimeout.current = setTimeout(() => whenWordAudioDone(1800, () => { if (tok === advanceToken.current) go(); }), baseMs + extraMs);
  }, []);
  const l1 = useL1Hint(wordProgress, lang);
  const { onResult: noteL1, clearHint } = l1;

  // The question queue: the quiz words plus re-asks of first-try misses
  // (utils/reask.js). A ref mirrors it so the auto-advance timer sees the
  // length the miss just produced. Score, answers and onAnswer = first tries.
  const [queue, setQueue] = useState(() => initQueue(words));
  const queueRef = useRef(queue);
  const retriesRef = useRef([]);
  const item = queue[currentIndex];
  const currentWord = item?.w;
  const isRetry = !!item?.retry;
  const total = queue.length;
  const scoreTotal = words.length;
  // "Question n of 10": re-asks don't grow the total, they keep the last number.
  const questionNum = queue.slice(0, currentIndex + 1).filter((q) => !q.retry).length;

  const advance = useCallback((finish) => {
    if (currentIndex + 1 >= queueRef.current.length) finish();
    else setCurrentIndex(i => i + 1);
  }, [currentIndex]);

  // On a first-try miss, queue the re-asks; on a re-ask, just record it.
  const noteResult = useCallback((correct) => {
    if (isRetry) {
      retriesRef.current.push({ wordId: currentWord.id, correct });
    } else if (!correct) {
      const next = scheduleReask(queueRef.current, currentIndex);
      if (next !== queueRef.current) { queueRef.current = next; setQueue(next); }
    }
  }, [isRetry, currentWord, currentIndex]);

  // Generate options for current question
  useEffect(() => {
    if (!currentWord) return;
    // Use pre-assigned distractors if available (from useQuizFlow preloading)
    const distractors = currentWord._distractors || getDistractors(currentWord, 3);
    setOptions(fisherYatesShuffle([currentWord, ...distractors]));
    setAnswered(null);
    setSelectedAnswer(null);
    setFeedbackMessage('');
    clearHint();
    questionShownAt.current = Date.now(); // fast-answer clock starts now
  }, [currentIndex, currentWord, clearHint]);

  // Cleanup timeout on unmount
  useLayoutEffect(() => () => { clearTimeout(feedbackTimeout.current); advanceToken.current++; }, []); // layout: before the stopped word reports its end

  const handleAnswer = useCallback((option) => {
    if (answered) return;

    const correct = option.id === currentWord.id;
    setSelectedAnswer(option.id);
    setAnswered(correct ? 'correct' : 'wrong');
    const entry = { wordId: currentWord.id, correct, selected: option.id };
    if (!isRetry) {
      setAnswers(prev => [...prev, entry]);
      analytics.quizAnswer(currentWord.id, correct, mode);
      onAnswer?.(item.orig, correct ? 'ok' : 'no');
    }
    noteResult(correct);
    const hint = noteL1(currentWord, correct, { firstTry: !isRetry });
    const firstTries = isRetry ? answers : [...answers, entry];
    const finalScore = score + (correct && !isRetry ? 1 : 0);

    if (correct) {
      if (!isRetry) setScore(s => s + 1);
      setStreak(s => s + 1);
      // Arcade gain: combo multiplier grows with the streak, ×1.5 fast bonus
      const fast = Date.now() - questionShownAt.current < FAST_ANSWER_MS;
      const newStreak = streak + 1;
      const arc = arcadeRef.current;
      arc.score += computeGain(newStreak, fast);
      if (fast) arc.fastAnswers += 1;
      if (newStreak > arc.bestStreak) arc.bestStreak = newStreak;
      setArcadeScore(arc.score);
      setFeedbackMessage(t('feedbackCorrect', lang, { word: currentWord.word }));
      playSound('correct');
      haptic('success');
      if (speakOnCorrect) speakWord(currentWord.word);
    } else {
      setStreak(0);
      setFeedbackMessage(t('feedbackWrong', lang, { word: currentWord.word }));
      playSound('wrong');
      haptic('error');
      if (speakDelay > 0) {
        sayLater(currentWord.word, speakDelay);
      } else if (speakOnCorrect) {
        speakWord(currentWord.word);
      }
    }

    // Auto-advance
    advanceLater(() => advance(() => onComplete({
      score: finalScore,
      total: scoreTotal,
      mode,
      answers: firstTries,
      retries: retriesRef.current.slice(),
      arcade: { ...arcadeRef.current },
    })), hint ? HINT_EXTRA_MS : 0, correct ? CORRECT_PAUSE_MS : MISS_PAUSE_MS);
  }, [answered, currentWord, item, isRetry, scoreTotal, score, streak, answers, onComplete, onAnswer, mode, lang, speakOnCorrect, speakDelay, sayLater, advance, advanceLater, noteResult, noteL1]);

  const handleSkip = useCallback(() => {
    if (answered) return;

    setAnswered('wrong');
    setFeedbackMessage(t('feedbackSkipped', lang, { word: currentWord.word }));
    const entry = { wordId: currentWord.id, correct: false, selected: null };
    if (!isRetry) {
      setAnswers(prev => [...prev, entry]);
      onAnswer?.(item.orig, 'skip');
    }
    noteResult(false);
    const hint = noteL1(currentWord, false, { firstTry: !isRetry });
    const firstTries = isRetry ? answers : [...answers, entry];
    setStreak(0);
    speakWord(currentWord.word);

    advanceLater(() => advance(() => onComplete({
      score,
      total: scoreTotal,
      mode,
      answers: firstTries,
      retries: retriesRef.current.slice(),
      arcade: { ...arcadeRef.current },
    })), hint ? HINT_EXTRA_MS : 0, MISS_PAUSE_MS);
  }, [answered, currentWord, item, isRetry, scoreTotal, score, answers, onComplete, onAnswer, mode, lang, advance, advanceLater, noteResult, noteL1]);

  // leave = the browser's Back: the same quit, but the screen has already changed (no result screen after it).
  const quit = useCallback((leave) => {
    clearTimeout(feedbackTimeout.current);
    advanceToken.current++;
    // quiz_quit is fired by useQuizFlow's handleQuizComplete, which knows the level
    onComplete({ score, total: answers.length, mode, answers, retries: retriesRef.current.slice(), quit: true, ...(leave ? { leave } : {}), arcade: { ...arcadeRef.current } });
  }, [score, mode, answers, onComplete]);
  const handleQuit = useCallback(() => quit(false), [quit]);
  useEffect(() => {
    if (!quitRef) return undefined;
    quitRef.current = () => quit(true);
    return () => { quitRef.current = null; };
  }, [quitRef, quit]);

  const openQuitConfirm = useCallback(() => setShowQuitConfirm(true), []);
  const closeQuitConfirm = useCallback(() => setShowQuitConfirm(false), []);

  return {
    currentIndex,
    currentWord,
    total,
    scoreTotal,
    questionNum,
    isRetry,
    score,
    streak,
    arcadeScore,
    answered,
    selectedAnswer,
    options,
    showQuitConfirm,
    feedbackMessage,
    l1Hint: l1.hint,
    handleAnswer,
    handleSkip,
    handleQuit,
    openQuitConfirm,
    closeQuitConfirm,
  };
}
