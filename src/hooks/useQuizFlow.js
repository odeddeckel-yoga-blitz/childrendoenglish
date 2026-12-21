import { useState, useCallback, useRef, useEffect } from 'react';
import { selectQuizWords, updateWordSR } from '../utils/spaced-repetition';
import { preloadImages } from '../utils/images';
import { updateStreak, updateDailyGoal } from '../utils/storage';
import { BADGES } from '../data/badges';
import { playSound } from '../utils/sound';
import { analytics } from '../utils/analytics';
import { sendLearn, sendLearnBatch } from '../utils/learnBeacon';
import { noteNoSetupAnswer } from '../utils/noSetupGame';
import { applyQuiz, topicsJustMastered, todayKey } from '../utils/mastery';
import { WORDS } from '../data/words';

// A player who has never finished a quiz nor answered a word (a quit keeps its
// word progress, so this stays true only until the first real answer).
const isFreshPlayer = (s) => !s?.totalQuizzes && !Object.keys(s?.wordProgress || {}).length;

// A brand-new player's first quiz is short: only ~1/3 finished the 10-question
// first quiz (onb funnel 10-18→21: 28 started, 9 done, 6 quit, 13 vanished).
// Reaching the result screen fast matters more than covering the whole set —
// the ladder's later steps revisit the same words anyway.
export const FIRST_QUIZ_LEN = 5;
export const QUIZ_LEN = 10;
// Photos of question 1 that hang (15 s each, utils/images.js) are tried for this long before the loading screen gives up.
const FIRST_PHOTOS_MAX_MS = 20000;

// Quiz sources whose answers are counted one by one (qs <src>_a<n>, see handleQuizAnswer); n is capped here.
const QS_ANSWER_SRCS = new Set(['map', 'letter']);
const QS_ANSWER_CAP = 10;

export default function useQuizFlow({ stats, setStats, navigate, knownLetters = null }) {
  // The current run, set in one place by startQuiz: its level, mode and the word pool it draws from (null = the level's
  // words). "Next quiz" and Retry read it, so they can't mix one quiz's level with another one's words.
  const [run, setRun] = useState({ level: null, mode: null, words: null });
  const { level: selectedLevel, mode: selectedMode, words: customWords } = run;
  const [quizWords, setQuizWords] = useState([]);
  const [quizResults, setQuizResults] = useState(null);
  const [loadingProgress, setLoadingProgress] = useState(0);
  // No question could start because its photos did not load: the loading screen says so and offers a retry.
  const [loadFailed, setLoadFailed] = useState(false);
  const lastStart = useRef([]); // the retry repeats this exact start (a ladder or shared set is not in customWords)

  // Where the running quiz was started from (qs learn event): menu | ladder |
  // shared | letter | mywords | learn | again | quick | other. A retry keeps the original.
  const srcRef = useRef('other');
  // B1 diagnostics (12-12), in memory only: q1Starts = first-quiz starts in this page load (a 2nd+ also sends
  // onb q1_restart, so q1_start can be read as devices); q1Open = a first quiz started with no answer yet (the tab
  // hiding then sends onb q1_left once: "left the tab" vs "sat stuck" before Q1).
  const q1Starts = useRef(0);
  const q1Open = useRef(false);
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState !== 'hidden' || !q1Open.current) return;
      q1Open.current = false;
      sendLearn('onb', 'q1_left');
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  // One token per start: cancelling the loading screen, or starting another quiz, retires the older start, so it can't
  // open its quiz seconds later over whatever the child is doing by then. The end of a quiz retires it too: its
  // background photo loading stops.
  const startToken = useRef(0);
  const cancelStart = useCallback(() => { startToken.current++; }, []);

  // runWords = the run's pool when this quiz replays only some of it ("same words again").
  const startQuiz = useCallback(async (level, mode, words = null, src, runWords = words) => {
    const token = ++startToken.current;
    if (src) srcRef.current = src;
    setRun({ level, mode, words: runWords });
    if (level) analytics.quizFunnelLevel(level);
    if (mode) analytics.quizFunnelMode(mode);
    navigate('loading');
    setLoadingProgress(0);
    setLoadFailed(false);
    lastStart.current = [level, mode, words, undefined, runWords];

    const { getWordsByLevel, getDistractors, WORDS } = await import('../data/words');
    const { filterByKnownLetters } = await import('../utils/letterFilter');
    const { gloss } = await import('../utils/i18n');
    // Distractors must not share a meaning with the target in the learner's language
    const uiLang = stats.uiLanguage || 'en';
    const glossOf = uiLang === 'en' ? null : (x) => gloss(x, uiLang);
    // Custom word lists (personal list) are parent-picked — never filtered.
    const pool = words || filterByKnownLetters(getWordsByLevel(level), knownLetters);
    // Distractor options must be readable too — restrict them to known letters
    // (getDistractors tops up from the full vocabulary only if it runs dry).
    const restrict = knownLetters?.length ? filterByKnownLetters(WORDS, knownLetters) : null;
    let selected = selectQuizWords(pool, stats.wordProgress, isFreshPlayer(stats) ? FIRST_QUIZ_LEN : QUIZ_LEN);
    // A brand-new player's first quiz is the pool's best-answered words, easiest
    // first (U2 eased Q1 only; 11-20: the whole quiz — utils/easyFirst.js).
    // `pool` is the given set when there is one (ladder batch, shared list), so
    // the pick never brings in a word from outside it.
    if (isFreshPlayer(stats)) {
      const [{ easyFirstQuiz }, { default: cdeStats }] = await Promise.all([
        import('../utils/easyFirst'), import('../data/cde-stats.json'),
      ]);
      selected = easyFirstQuiz(selected, pool, cdeStats.words);
    }

    if (token !== startToken.current) return;
    if (selected.length === 0) {
      navigate('menu');
      return;
    }

    // Pre-assign distractors so the same ones are used during preload and display
    const wordDistractions = new Map(selected.map(w => [w.id, getDistractors(w, 3, restrict, glossOf)]));

    // The photos one question shows. In picture mode the wrong answers are words, so only its own.
    const photosOf = (w) => (mode === 'image' ? [w] : [w, ...wordDistractions.get(w.id)]);
    const photosLoad = async (w) => {
      const { missing } = await preloadImages(photosOf(w), (progress) => {
        if (token === startToken.current) setLoadingProgress(progress * 100);
      });
      return missing.length === 0;
    };

    // Start as soon as the first question has its photos (12-22: all of them, 1.2-1.6 MB, took 7 s at 1.6 Mbps and
    // 15 s on 3G). A question whose photos fail here is dropped and the next one leads.
    let validWords = [];
    if (navigator.onLine === false) {
      // Offline a photo that is not on the device can't arrive later: keep only the questions that have theirs.
      const ok = await Promise.all(selected.map(photosLoad));
      validWords = selected.filter((_, i) => ok[i]);
    } else {
      const since = Date.now();
      for (let i = 0; i < selected.length && validWords.length === 0 && token === startToken.current; i++) {
        setLoadingProgress(0);
        if (await photosLoad(selected[i])) validWords = selected.slice(i);
        else if (Date.now() - since > FIRST_PHOTOS_MAX_MS) break;
      }
    }
    if (token !== startToken.current) return; // a retry or another quiz took over meanwhile

    if (validWords.length === 0) {
      setLoadFailed(true);
      return;
    }

    // Attach pre-assigned distractors to each word
    const wordsWithDistractors = validWords.map(w => ({
      ...w,
      _distractors: wordDistractions.get(w.id),
    }));

    setQuizWords(wordsWithDistractors);
    analytics.quizStart(mode, level);
    sendLearn('quiz_start', mode || 'unknown');
    sendLearn('qs', `${isFreshPlayer(stats) ? 'new-' : ''}${srcRef.current}_start`);
    // q1_v2 (11-20): this first quiz has the 11-20 rules (best-answered words; an audio
    // quiz also shows the word). Counts next to q1_start, which keeps its meaning.
    if (isFreshPlayer(stats)) {
      sendLearn('onb', 'q1_start'); sendLearn('onb', 'q1_v2');
      if (q1Starts.current++ > 0) sendLearn('onb', 'q1_restart');
      q1Open.current = true;
    }
    const stateMap = { image: 'imageQuiz', word: 'wordQuiz', audio: 'audioQuiz', listen: 'listenMatchQuiz' };
    navigate(stateMap[mode] || 'imageQuiz');

    // The rest in the background, in question order and one at a time, so the spoken word and the question on screen
    // keep most of a slow line. A photo that fails or is late here is safe: the quiz screens ask for it again and
    // fall back to the word or its meaning (quizLatePhoto.test.jsx).
    (async () => {
      for (const photo of new Set(validWords.slice(1).flatMap(photosOf))) {
        if (token !== startToken.current) return;
        await preloadImages([photo], () => {});
      }
    })();
  }, [navigate, stats, knownLetters]);

  const retryQuiz = useCallback(() => startQuiz(...lastStart.current), [startQuiz]);

  // Where in the first quiz does a brand-new player stop? q1_start/done/quit
  // can't tell (2026-10-25: 16 of 34 first quizzes ended with neither), so
  // each first-quiz answer fires onb q1_a<n>_<ok|no|skip>.
  const handleQuizAnswer = useCallback((index, result) => {
    q1Open.current = false;
    if (isFreshPlayer(stats)) sendLearn('onb', `q1_a${index + 1}_${result}`);
    // Map/letter answer counter (12-19 trace; REMOVE 2027-02-28 with its api/land.js pin): qs <map|letter>_a<n> = a quiz
    // started from the topic map or the letter path reached first-try answer n (1-10). Daily totals only: no result,
    // no word, no identifier; nothing stored on the device. Why do ~35% of map and ~12% of letter starts never finish?
    if (QS_ANSWER_SRCS.has(srcRef.current) && Number.isInteger(index) && index >= 0) {
      sendLearn('qs', `${srcRef.current}_a${Math.min(index + 1, QS_ANSWER_CAP)}`);
    }
    // no-setup arm (utils/noSetupGame.js, dark): nsf @ app~a = this device's first answer after the landing, once
    if (result === 'ok' || result === 'no') noteNoSetupAnswer('app');
  }, [stats]);

  const handleQuizComplete = useCallback((results) => {
    const { score, total, answers, mode, quit } = results;
    startToken.current++; // stop loading photos for a quiz that is over

    // Per-word learning tallies → one batched cookieless beacon per quiz
    // (feeds the Word Learning Optimizer's hardest-words ranking).
    if (Array.isArray(answers) && answers.length > 0) {
      sendLearnBatch(answers.map(a => ({ e: a.correct ? 'ans_ok' : 'ans_no', i: String(a.wordId) })));
      // Per-asset split (amber lesson: a hard word under ONE probe = that asset's
      // problem — image / audio / the word itself). Separate batch (30-event cap).
      const probe = { image: 'img', word: 'txt', listen: 'aud', audio: 'aud' }[mode];
      if (probe) sendLearnBatch(answers.map(a => ({ e: a.correct ? 'ansm_ok' : 'ansm_no', i: `${a.wordId}@${probe}` })));
      // What a wrong answer picked instead (target@chosen): a word that's hard
      // under one probe could be a bad asset, or one distractor that reads as a
      // second right answer — only the pick tells them apart (arrow, 10-28).
      const picks = answers.filter(a => !a.correct && a.selected != null);
      if (picks.length > 0) sendLearnBatch(picks.map(a => ({ e: 'ansx', i: `${a.wordId}@${a.selected}` })));
    }
    // Re-asks of first-try misses (utils/reask.js, roadmap RL1): did the word
    // come back right 2–5 questions later? Kept out of ans_* so first-try stats
    // stay comparable with before.
    if (Array.isArray(results.retries) && results.retries.length > 0) {
      sendLearnBatch(results.retries.map(r => ({ e: r.correct ? 'rq_ok' : 'rq_no', i: String(r.wordId) })));
    }

    // Pure completion routine: applied inside the functional setStats updater
    // (safe against concurrent updates, StrictMode-friendly) AND once against
    // the current stats snapshot to derive the new-best flags for
    // the result screen. Nothing mutates stats mid-quiz, so both runs agree.
    const today = todayKey();
    const completeQuiz = (prev) => {
      let updated = { ...prev };
      let arcadeNewBest = false;
      let newBadges = [];

      // A quit is not a completed quiz: keep the learning that happened
      // (word progress, daily goal) but don't count the quiz, award
      // streak/badges, or unlock levels.
      if (!quit) {
        updated = {
          ...updated,
          totalQuizzes: updated.totalQuizzes + 1,
          quizHistory: [
            ...updated.quizHistory,
            { date: new Date().toISOString(), mode, level: selectedLevel, score, total },
          ],
        };

        // Update best score
        if (selectedLevel && score > (updated.bestScores[selectedLevel] || 0)) {
          updated.bestScores = { ...updated.bestScores, [selectedLevel]: score };
        }

        // Unlock next level
        if (selectedLevel && score >= 7 && total === QUIZ_LEN) {
          const levels = ['beginner', 'intermediate', 'advanced'];
          const idx = levels.indexOf(selectedLevel);
          if (idx < levels.length - 1) {
            const nextLevel = levels[idx + 1];
            if (!updated.unlockedLevels.includes(nextLevel)) {
              updated.unlockedLevels = [...updated.unlockedLevels, nextLevel];
            }
          }
        }

        // Arcade bookkeeping: per-mode best combo score, modes played, categories tried
        const arcade = { ...(updated.arcade || {}) };
        const bestByMode = { ...(arcade.bestByMode || {}) };
        const runScore = results.arcade?.score || 0;
        if (mode && runScore > (bestByMode[mode] || 0)) {
          bestByMode[mode] = runScore;
          arcadeNewBest = true;
        }
        arcade.bestByMode = bestByMode;
        const modesPlayed = new Set(arcade.modesPlayed || []);
        if (mode) modesPlayed.add(mode);
        arcade.modesPlayed = [...modesPlayed];
        const cats = new Set(arcade.categoriesTried || []);
        quizWords.forEach(w => { if (w.category) cats.add(w.category); });
        arcade.categoriesTried = [...cats];
        updated.arcade = arcade;
      }

      // Mastery map (kit RL16 rules, utils/mastery.js): first tries + re-asks
      updated.wordMap = applyQuiz(updated.wordMap, { answers: answers || [], retries: results.retries || [] }, today).map;

      // Update word progress from answers
      if (answers) {
        let wp = { ...updated.wordProgress };
        answers.forEach(({ wordId, correct }) => {
          wp = updateWordSR(wp, wordId, correct);
        });
        updated.wordProgress = wp;
      }

      if (!quit) {
        // Update streak and daily goal
        updated = updateStreak(updated);
        updated = updateDailyGoal(updated, answers?.length || total);

        // Check badges
        const game = { score, total, mode, level: selectedLevel };
        BADGES.forEach(badge => {
          if (!updated.badges.includes(badge.id) && badge.check(updated, game)) {
            newBadges.push(badge.id);
          }
        });
        if (newBadges.length > 0) {
          updated.badges = [...updated.badges, ...newBadges];
        }

      } else {
        updated = updateDailyGoal(updated, answers?.length || 0);
      }

      return { updated, newBadges, arcadeNewBest };
    };

    // Snapshot run: derive result-screen flags + reward sound
    const { newBadges, arcadeNewBest, updated: after } = completeQuiz(stats);
    // Mastery events from the same snapshot (the updater below may run twice)
    const mm = applyQuiz(stats.wordMap, { answers: answers || [], retries: results.retries || [] }, today);
    const mmEvents = mm.events.map(([e, i]) => ({ e, i }));
    for (const c of topicsJustMastered(stats.wordMap || {}, after.wordMap || {}, WORDS)) mmEvents.push({ e: 'mm_tmast', i: c });
    if (mmEvents.length) sendLearnBatch(mmEvents.slice(0, 30));
    if (newBadges.length > 0) {
      playSound('badge');
    }

    setStats(prev => completeQuiz(prev).updated);
    setQuizResults({ ...results, arcadeNewBest });
    q1Open.current = false;
    if (isFreshPlayer(stats)) sendLearn('onb', quit ? 'q1_quit' : 'q1_done');
    sendLearn('qs', `${isFreshPlayer(stats) ? 'new-' : ''}${srcRef.current}_${quit ? 'quit' : 'done'}`);
    if (quit) {
      analytics.quizQuit(mode, selectedLevel, answers?.length ?? 0);
      sendLearn('quiz_quit', mode || 'unknown');
    } else {
      analytics.quizComplete(mode, selectedLevel, score, total);
      sendLearn('quiz_done', mode || 'unknown');
    }
    if (!results.leave) navigate('finished'); // leave = browser Back: already on the screen below
  }, [selectedLevel, navigate, setStats, stats, quizWords]);

  const handleStartPersonalQuiz = useCallback((words, mode, src = 'personal') => {
    startQuiz(null, mode, words, src);
  }, [startQuiz]);

  return {
    selectedLevel,
    selectedMode,
    quizWords,
    quizResults,
    customWords,
    loadingProgress,
    loadFailed,
    startQuiz,
    cancelStart,
    retryQuiz,
    handleQuizAnswer,
    handleQuizComplete,
    handleStartPersonalQuiz,
  };
}
