import { useState, useEffect, useLayoutEffect, useRef, useCallback, lazy, Suspense, useMemo } from 'react';
import ErrorBoundary from './components/ErrorBoundary';
import LoadingScreen from './components/LoadingScreen';
import Menu from './components/Menu';
import LandingPage from './components/LandingPage';
import Confetti from './components/Confetti';
import { loadStats, statsKey, isDarkMode, saveDarkMode, isSoundEnabled, saveSoundEnabled, loadPlayerRegistry, updateStreak, updateDailyGoal, touchLastActive, shouldResumeActivePlayer, formatLocalDate, loadWordInbox, saveWordInbox, WORD_INBOX_KEY, addPlayer, saveStats } from './utils/storage';
import { applyInboxEntries, splitInbox, reviewTodayWords, reviewTodayCount, REVIEW_MAX } from './utils/wordMemory';
import { initTTS, installAudioUnlock } from './utils/sound';
import { isRTL, t, loadLocale } from './utils/i18n';
import usePlayerStats from './hooks/usePlayerStats';
import useQuizFlow from './hooks/useQuizFlow';
import usePlayerManagement from './hooks/usePlayerManagement';
import useInstallPrompt from './hooks/useInstallPrompt';
import { analytics } from './utils/analytics';
import { getDueWords, isKnownCard, updateWordSR } from './utils/spaced-repetition';
import { pickTodayWords, TODAY_SIZE } from './utils/todayRun';
import { practiceTopic, pickPractice } from './utils/practice';
import { ladderTreat, sendCycle } from './utils/ladderArm';
import { treatFor } from './utils/visitorArm';
import { noteKnownAnswers, noteKnownWords } from './utils/knownTally';
import { filterByKnownLetters } from './utils/letterFilter';
import { sendLearn } from './utils/learnBeacon';
import { noteAppActivity } from './utils/activityFlow';
import { writeScreen, startHistory, renameScreen, ownPop, clearHash, leaveDeadEntry, screenBelow } from './utils/appHistory';
import { showsHomeNext, nextTally, missedWords, pickNext, learnedCount, playedGames, nextNewGame, noteGameLaunch, gameName, nextGameTappedToday, noteNextGameTap } from './utils/homeNext';
import { WORDS, CATEGORIES } from './data/words';
import { topicPath } from './data/topicPages';
import { cycleState, advanceCycle, batchLabel, batchCount, batchWords, stepsFor, bonusFor, findStep, CYCLE_V, migrateCycle, cycleOrder, ORDER_MIX, buildSet, packSet, savedSet, openSet, repeatSet, masteredCount, hasPassedQuiz, outOfOrder, noteOutOfOrder } from './utils/learningCycle';
import LadderMap from './components/LadderMap';
import LadderStrip from './components/LadderStrip';

import { PracticeLookContext } from './components/PracticeLook';
import SetPicker from './components/SetPicker';
import LetterFix from './components/LetterFix';
import SentenceGap from './components/SentenceGap';
import BatchComplete from './components/BatchComplete';

// Screens that show the ladder progress strip while a ladder step runs.
// U3: the first flashcard deck for an English/Spanish newcomer
const FIRST_DECK = 5;
const LADDER_STRIP_STATES = new Set(['imageQuiz', 'wordQuiz', 'audioQuiz', 'listenMatchQuiz', 'flashcards', 'letterFix', 'sentenceGap']);


const Onboarding = lazy(() => import('./components/Onboarding'));
const LevelSelect = lazy(() => import('./components/LevelSelect'));
const ImageQuiz = lazy(() => import('./components/ImageQuiz'));
const WordQuiz = lazy(() => import('./components/WordQuiz'));
const AudioQuiz = lazy(() => import('./components/AudioQuiz'));
const ListenMatchQuiz = lazy(() => import('./components/ListenMatchQuiz'));
const ResultScreen = lazy(() => import('./components/ResultScreen'));
const LearnMode = lazy(() => import('./components/LearnMode'));
const FlashcardMode = lazy(() => import('./components/FlashcardMode'));
const BadgesView = lazy(() => import('./components/BadgesView'));
const ProgressDashboard = lazy(() => import('./components/ProgressDashboard'));
// AssessmentFlow removed — levels unlock via quiz scores
const PersonalWordList = lazy(() => import('./components/PersonalWordList'));
const UpdatePrompt = lazy(() => import('./components/UpdatePrompt'));
const PrivacyPolicy = lazy(() => import('./components/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./components/TermsOfService'));
const PlayerCreate = lazy(() => import('./components/PlayerCreate'));
const PlayerSelect = lazy(() => import('./components/PlayerSelect'));
const PlayerManage = lazy(() => import('./components/PlayerManage'));
const ProfilePicker = lazy(() => import('./components/ProfilePicker'));
const LearningPath = lazy(() => import('./components/LearningPath'));
const ParentDashboard = lazy(() => import('./components/ParentDashboard'));
const DailyReview = lazy(() => import('./components/DailyReview'));
const TodayRun = lazy(() => import('./components/TodayRun'));
const LightningRound = lazy(() => import('./components/LightningRound'));
const LetterPath = lazy(() => import('./components/LetterPath'));
const WordCheck = lazy(() => import('./components/WordCheck'));

// State-to-path mapping for browser history (top-level screens only; the play screens share one entry, utils/appHistory.js)
// "/" is the hub, a static page (scripts/hub/), since 12-25: a device without a player gets the landing at /app.
const STATE_TO_PATH = {
  landing: '/app',
  menu: '/app',
  levelSelect: '/play',
  learning: '/learn',
  flashcards: '/flashcards',
  badges: '/badges',
  progress: '/progress',
  learningPath: '/path',
  parentDashboard: '/parent',
  privacy: '/privacy',
  playerSelect: '/players',
  playerManage: '/manage',
  playerCreate: '/new-player',
  personalList: '/my-words',
  letterPath: '/letters',
  terms: '/terms',
  dailyReview: '/daily-review',
  today: '/today',
};

const PATH_TO_STATE = Object.fromEntries(
  Object.entries(STATE_TO_PATH).map(([state, path]) => [path, state])
);

function SuspenseFallback({ lang = 'en' }) {
  const [showRetry, setShowRetry] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShowRetry(true), 10000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      {showRetry && (
        <button
          onClick={() => window.location.reload()}
          className="text-sm text-blue-600 hover:underline"
        >
          {t('loadingRetry', lang)}
        </button>
      )}
    </div>
  );
}

function getInitialState() {
  // "Learn words" on the hub (utils/practice.js): no create-player step. The first visit gets the app's own no-name player.
  if (practiceTopic() && !loadPlayerRegistry()?.players?.length) {
    const urlLang = new URLSearchParams(window.location.search).get('lang');
    const uiLanguage = ['he', 'es', 'ar'].includes(urlLang) ? urlLang : 'en';
    const id = addPlayer(t('defaultPlayerName', uiLanguage), '', true, true);
    saveStats({ ...loadStats(id), uiLanguage, hasSeenOnboarding: true }, id);
  }
  const registry = loadPlayerRegistry();
  const stats = registry ? loadStats(registry.activePlayerId) : loadStats();
  // A direct link to the privacy policy or terms (About page, footer, a parent checking
  // before a child plays) opens that page for everyone, new visitor or returning player.
  if (window.location.pathname === '/privacy' || window.location.pathname === '/terms') {
    return { gameState: window.location.pathname.slice(1), registry, stats };
  }
  // Returning users skip the marketing landing entirely:
  // one player → straight to menu; a family → pick who's playing.
  if (registry?.players?.length >= 2) {
    // ...unless this is a quick return (e.g. back from an arcade game page):
    // resume the active player instead of asking again.
    return { gameState: shouldResumeActivePlayer(registry) ? 'menu' : 'playerSelect', registry, stats };
  }
  if (registry?.players?.length === 1) {
    return { gameState: 'menu', registry, stats };
  }
  // A localized "start" button (e.g. /he/ → /new-player?lang=he) goes straight to
  // create-player in that language: no second landing, no language question.
  const urlLang = new URLSearchParams(window.location.search).get('lang');
  if (window.location.pathname === '/new-player') {
    return { gameState: 'playerCreate', registry, stats: ['he', 'es', 'ar'].includes(urlLang) ? { ...stats, uiLanguage: urlLang } : stats };
  }
  return { gameState: 'landing', registry, stats };
}

// ?topic=<category> from a topic page (/he/english-games/animals/): the first
// quiz uses that topic instead of the default batch.
function initialTopic() {
  const topic = new URLSearchParams(window.location.search).get('topic');
  return CATEGORIES.includes(topic) ? topic : null;
}

// ?review=1 from an end-of-activity "words to review today" link (public/word-mem.js):
// once a player is on the menu, open the short review with those words.
function initialReview() {
  return new URLSearchParams(window.location.search).get('review') === '1';
}
const KNOWN_WORD_IDS = new Set(WORDS.map((w) => w.id));
// The ladder-next split by device (utils/ladderArm.js, kit arm-bit, salt 'ladder'), read once per load. true = the
// treatment (5-step ladder, one word memory, home Next card + 6-item More, mixed order); false = main's behaviour.
const LADDER_TREAT = ladderTreat();
// The known split by device (utils/visitorArm.js, salt 'known'): true = known on two days (wpV 2); false = main's rule.
const KNOWN_TREAT = treatFor('known');
// The step Continue opens. 11-02 read: with flashcards first, new players' first quiz fell from 27 done (10-27..30)
// to 2 (10-31..11-01). A brand-new player's first Continue opens the first quiz; the flashcard step (still current)
// follows it. The home card names this same step.
const launchIdx = (steps, idx, fresh) => (fresh && idx === 0 && steps[0]?.key === 'fc' && steps[1]?.kind === 'quiz' ? 1 : idx);
// Screens with a run on them: another tab's save waits until the child leaves (usePlayerStats).
const RUN_STATES = new Set(['loading', 'imageQuiz', 'wordQuiz', 'audioQuiz', 'listenMatchQuiz', 'lightning', 'flashcards',
  'letterFix', 'sentenceGap', 'today', 'dailyReview']);
// The screens of a practice round (?practice=): they wear the hub's look (components/PracticeLook.jsx, src/practice.css).
const PRACTICE_LOOK_STATES = new Set(['loading', 'audioQuiz', 'listenMatchQuiz', 'flashcards', 'finished']);
const allGames = (lang) => (lang === 'he' ? '/he/english-games/' : '/games/');
// Screens where nobody is known to be playing yet: the inbox waits.
const NO_FOLD_STATES = new Set(['landing', 'playerSelect', 'playerCreate', 'onboarding', 'privacy', 'terms', 'admin']);

export default function App() {
  const initial = useRef(getInitialState());
  const pendingTopic = useRef(initialTopic());
  const pendingReview = useRef(initialReview());
  const pendingPractice = useRef(practiceTopic());
  // The practice round on screen: { topic, words }. A result belongs to it when the quiz drew from the same array.
  const [practiceRun, setPracticeRun] = useState(null);

  const { stats, setStats, syncStats, adopted } = usePlayerStats(initial.current.stats, initial.current.registry?.activePlayerId);
  const [gameState, setGameState] = useState(() => initial.current.gameState);
  // The day's "Today" words are picked once per visit to the screen (picking
  // is random — a re-render must not swap the words mid-run).
  const todayWords = useRef(null);
  useEffect(() => { if (gameState !== 'today') todayWords.current = null; }, [gameState]);
  // The current screen for land-beacon.js's t1 (first real tap while playing, kit R2X7).
  useEffect(() => { document.documentElement.setAttribute('data-view', gameState); }, [gameState]);
  const [darkMode, setDarkMode] = useState(() => isDarkMode());
  const [soundEnabled, setSoundEnabled] = useState(() => isSoundEnabled());

  const [showProfilePicker, setShowProfilePicker] = useState(false);
  const [learnWords, setLearnWords] = useState(null);
  // The words missed in a quiz a new child failed: shown as flashcards, then the same quiz again (12-22).
  const [teachWords, setTeachWords] = useState(null);
  const [checkWord, setCheckWord] = useState(null); // word-of-the-day check target
  const [sharedWords, setSharedWords] = useState(null);
  const [focusedWords, setFocusedWords] = useState(null);
  // Practice ladder: the active word set is the cycle batch (position in stats.cycle)
  // or another set (words + done steps in stats.set, learningCycle.js packSet).
  // cycleRun marks an in-flight quiz as a ladder step; ladderStepKey = which.
  const [cycleRun, setCycleRun] = useState(false);
  // Returning home (utils/homeNext.js; owner D4 11-26: every returning player): the app opened with a player created
  // before this sitting → one smart Next card + the trimmed More. A first visit keeps today's home. Treatment arm only
  // since the 11-27 split (the control arm keeps main's home).
  const [returningHome] = useState(() => showsHomeNext(initial.current.registry, LADDER_TREAT));
  // "Missed since the last visit" = last answered before this page load
  const visitStart = useRef(Date.now());
  // Movement between activities (g2/g3/hop, kit §5.55): each play screen entered, and whether the ladder sent it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { noteAppActivity(gameState, cycleRun ? 'ladder' : 'menu'); }, [gameState]);
  const [batchDoneNum, setBatchDoneNum] = useState(null);
  const [ladderStepKey, setLadderStepKey] = useState(null);
  // Start/Continue launch the next step directly (persona P2); the step map is a
  // side door. Set → the effect below starts the current step once state settles.
  const [pendingStart, setPendingStart] = useState(false);
  const [bonusDone, setBonusDone] = useState([]); // optional bonus steps finished this session
  const sessionSeed = useMemo(() => Math.floor(Date.now() / 3600000), []);
  const [isOffline, setIsOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine);
  // Leaving the SPA (arcade game pages are separate documents) counts as
  // activity, so the return trip resumes the player (see RESUME_WINDOW_MS).
  useEffect(() => {
    const stamp = () => touchLastActive();
    window.addEventListener('pagehide', stamp);
    document.addEventListener('visibilitychange', stamp);
    return () => { window.removeEventListener('pagehide', stamp); document.removeEventListener('visibilitychange', stamp); };
  }, []);
  const [storageFull, setStorageFull] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const mainRef = useRef(null);
  const prevBadgeCount = useRef(stats.badges?.length || 0);

  const gameStateRef = useRef(initial.current.gameState);
  // where privacy/terms should return to (a direct link with no player yet → the landing)
  const legalReturnRef = useRef(initial.current.registry?.players?.length ? 'menu' : 'landing');

  const navigate = useCallback((newState, direction = 'forward') => {
    // Remember where legal pages were opened from so Back returns there
    if ((newState === 'privacy' || newState === 'terms')
        && gameStateRef.current !== 'privacy' && gameStateRef.current !== 'terms') {
      legalReturnRef.current = gameStateRef.current;
    }
    gameStateRef.current = newState;
    setGameState(newState);
    touchLastActive();
    writeScreen(newState, STATE_TO_PATH[newState], direction);
    analytics.screenView(newState);
    const features = ['landing', 'learning', 'flashcards', 'badges', 'progress', 'personalList', 'learningPath', 'letterPath', 'parentDashboard', 'dailyReview'];
    if (features.includes(newState)) analytics.featureUse(newState);
  }, []);

  // Extracted hooks
  const {
    playerRegistry, activePlayer,
    handleCreatePlayer, handleSelectPlayer, handleUpdatePlayer,
    handleResetPlayer, handleDeletePlayer,
  } = usePlayerManagement({ navigate, setStats });

  const wrappedDeletePlayer = useCallback((id) => {
    setShowProfilePicker(false);
    handleDeletePlayer(id);
  }, [handleDeletePlayer]);

  const { showInstallBanner, handleInstall, dismissInstall, isIOS } = useInstallPrompt({
    gameState,
    totalQuizzes: stats.totalQuizzes,
  });

  // Show confetti when new badges are earned
  useEffect(() => {
    const currentCount = stats.badges?.length || 0;
    if (currentCount > prevBadgeCount.current) {
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 3500);
      prevBadgeCount.current = currentCount;
      return () => clearTimeout(timer);
    }
    prevBadgeCount.current = currentCount;
  }, [stats.badges]);

  // Keep gameStateRef in sync for state changes that bypass navigate()
  // (hash routes, popstate)
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // Move focus to main container on view change for screen readers
  useEffect(() => {
    if (mainRef.current) mainRef.current.focus();
  }, [gameState]);

  // All SPA routes canonicalize to homepage (robots.txt blocks crawling of app screens)
  useEffect(() => {
    const path = STATE_TO_PATH[gameState];
    if (path) {
      const canonical = document.querySelector('link[rel="canonical"]');
      if (canonical) {
        canonical.setAttribute('href', 'https://childrendoenglish.com/');
      }
    }
  }, [gameState]);

  // Dark mode sync
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Language direction sync + meta tags
  const lang = stats.uiLanguage || 'en';
  const [, forceUpdate] = useState(0);
  useEffect(() => {
    if (lang !== 'en') loadLocale(lang).then(() => forceUpdate(n => n + 1));
    // Beacon-readable language flag (land/learn beacons + games tag events with it)
    try { localStorage.setItem('cde_lang', lang); } catch { /* storage unavailable */ }
    document.documentElement.dir = isRTL(lang) ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) {
      desc.setAttribute('content', lang === 'he'
        ? 'אפליקציה חינמית ללימוד אוצר מילים באנגלית לילדים בגילאי 6-12. למדו כ-300 מילים באנגלית דרך חידוני תמונות, כרטיסיות ואתגרי שמע. ללא פרסומות, ללא צורך בהרשמה.'
        : 'Help your kids grow their English vocabulary through fun image quizzes, flashcards, and audio challenges. Perfect for ages 6-12, with Hebrew support.');
    }
    const kw = document.querySelector('meta[name="keywords"]');
    if (kw) {
      kw.setAttribute('content', lang === 'he'
        ? 'לימוד אנגלית לילדים, משחקי אנגלית, אוצר מילים באנגלית, פלאש קארדס, עברית אנגלית, אפליקציה חינוכית, הגייה אנגלית, משחקים חינוכיים לילדים, אפליקציה אנגלית חינם, דוברי עברית אנגלית'
        : 'english vocabulary, kids learning, vocabulary quiz, english for kids, learn english, flashcards, hebrew english, ESL games for children, english words for kids, learn english vocabulary online free, english learning app for kids, picture vocabulary games, vocabulary builder kids, english practice kids, educational games kids, free english learning games, english pronunciation app for kids, bilingual vocabulary app, hebrew english learning app, spaced repetition vocabulary kids, esl practice app for kids');
    }
    const ogLocale = document.querySelector('meta[property="og:locale"]');
    const OG = { he: 'he_IL', es: 'es_ES', ar: 'ar_AR' };
    if (ogLocale) ogLocale.setAttribute('content', OG[lang] || 'en_US');
  }, [lang]);

  // Read ?lang= URL param on mount (for hreflang SEO)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get('lang');
    if (['he', 'es', 'ar'].includes(urlLang) && lang !== urlLang) {
      setStats(prev => ({ ...prev, uiLanguage: urlLang }));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Init TTS
  useEffect(() => { initTTS(); installAudioUnlock(); }, []);

  // Online/offline detection
  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  // Storage full detection
  useEffect(() => {
    const handleStorageFull = () => setStorageFull(true);
    window.addEventListener('storagefull', handleStorageFull);
    return () => window.removeEventListener('storagefull', handleStorageFull);
  }, []);

  // Another tab saved this player: show its version when this tab is idle. During a run nothing moves under the child;
  // the run's own saves go on top of the other tab's version (hooks/usePlayerStats.js), and leaving the run syncs.
  useEffect(() => {
    const sync = () => { if (document.visibilityState !== 'hidden' && !RUN_STATES.has(gameStateRef.current)) syncStats(); };
    sync();
    const onStorage = (e) => { if (e.key === statsKey(playerRegistry?.activePlayerId)) sync(); };
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', sync);
    return () => { window.removeEventListener('storage', onStorage); document.removeEventListener('visibilitychange', sync); };
  }, [gameState, playerRegistry?.activePlayerId, syncStats]);

  // The known split's beacons (src/utils/knownTally.js, salt 'known'): both arms = later-day first-try answers (kna) +
  // the knd device funnel, from the change between two saves of the SAME player (a player switch only re-bases);
  // treatment only = one wkn per word per device the first time the two-day rule marks it known (earlier known words
  // of a player are seeded without an event).
  const knownPrev = useRef({ pid: null, wp: null });
  useEffect(() => {
    const pid = playerRegistry?.activePlayerId || null;
    const wp = stats.wordProgress;
    const prev = knownPrev.current;
    // answers taken over from another tab were counted there: start from that version
    if (adopted.current) { prev.wp = adopted.current.wordProgress; adopted.current = null; }
    if (prev.pid === pid && prev.wp) noteKnownAnswers(prev.wp, wp);
    knownPrev.current = { pid, wp };
    noteKnownWords(wp, pid);
  }, [stats.wordProgress, playerRegistry?.activePlayerId, adopted]);

  const quizFlow = useQuizFlow({ stats, setStats, navigate, knownLetters: activePlayer?.knownLetters });

  // ⚡ Lightning Round finished: persist per-mode best + rounds count.
  // ---- Practice ladder controller ----------------------------------------
  const canReadNow = activePlayer?.canRead ?? true;
  // R2C4: a brand-new player with the Hebrew interface starts on the loanword set
  // ("You already know these!"); any progress at all → the normal batch path.
  const isFresh = !(stats.totalQuizzes || 0) && !Object.keys(stats.wordProgress || {}).length;
  const starterFirst = lang === 'he' && isFresh;
  const klNow = activePlayer?.knownLetters;

  // The active set: the player's saved set, else the current cycle batch.
  const activeSet = useMemo(() => {
    const picked = savedSet(stats);
    if (picked) return picked;
    const { batch } = cycleState(stats);
    const built = buildSet('batch', { stats, knownLetters: klNow });
    // labelParts, not a baked string: lazy-loaded locale strings arrive after
    // this memo, so the render site translates (LadderMap re-renders then).
    return { ...built, source: 'batch', labelParts: { num: batch + 1, label: batchLabel(batch, klNow, cycleOrder(stats)) } };
  }, [stats, klNow]);

  const ladderSteps = useMemo(() => stepsFor(canReadNow, activeSet.words), [canReadNow, activeSet]);
  // Batch steps done out of order (a newcomer's quiz before its flashcards), kept with the record for this batch only.
  const extraDone = useMemo(() => outOfOrder(stats, cycleState(stats, canReadNow, activeSet.words).batch), [stats, canReadNow, activeSet]);

  // Position: batch sets derive from stats.cycle.stage; other sets from stats.set.done.
  const ladderPos = useMemo(() => {
    if (activeSet.source === 'batch') {
      const { stage } = cycleState(stats, canReadNow, activeSet.words);
      const idx = Math.min(stage, ladderSteps.length - 1);
      return { currentKey: ladderSteps[idx]?.key, doneKeys: [...ladderSteps.slice(0, idx).map((st) => st.key), ...extraDone] };
    }
    const remaining = ladderSteps.find((st) => !activeSet.done.includes(st.key));
    return { currentKey: remaining?.key, doneKeys: activeSet.done };
  }, [activeSet, stats, ladderSteps, extraDone, canReadNow]);
  const bonusSteps = useMemo(() => bonusFor(canReadNow, activeSet.words), [canReadNow, activeSet]);

  // 11-18 ladder cut (11 → 5 steps): a stored v1 position is mapped forward once
  // and saved, with this learner's canRead and set (migrateCycle keeps every
  // finished step; words, badges and mastery live elsewhere and are untouched).
  useEffect(() => {
    const c = stats.cycle;
    if (!LADDER_TREAT || !c || c.v === CYCLE_V) return; // the control arm keeps main's 11-step record
    setStats((prev) => (prev.cycle && prev.cycle.v !== CYCLE_V
      ? { ...prev, cycle: migrateCycle(prev.cycle, canReadNow, batchWords(prev.cycle.batch ?? 0, klNow)) }
      : prev));
  }, [stats.cycle, canReadNow, klNow, setStats]);

  const openLadder = useCallback((source = 'batch', letters = null, start = false) => {
    const set = source === 'batch' ? null
      : packSet(source, buildSet(source, { stats, knownLetters: klNow, letters, seed: sessionSeed }));
    setStats((prev) => { const { set: old, ...rest } = prev; return set ? { ...rest, set } : old ? rest : prev; });
    setBonusDone([]);
    if (start) setPendingStart(true);
    else navigate('ladder');
  }, [stats, klNow, sessionSeed, navigate, setStats]);

  // Continue: a set the child is in the middle of goes on where it stopped (also after a reload or a game step);
  // otherwise the starter set (a Hebrew newcomer) or the cycle batch.
  const midSet = useMemo(() => openSet(stats, canReadNow), [stats, canReadNow]);
  const continueLadder = useCallback((start) => {
    if (!midSet) { openLadder(starterFirst ? 'starter' : 'batch', null, start); return; }
    setBonusDone([]);
    if (start) setPendingStart(true); else navigate('ladder');
  }, [midSet, openLadder, starterFirst, navigate]);

  // Launch a step (any step — free navigation). Fires cyc_start on a set's first step.
  const startLadderStep = useCallback((stepKey, wordsOverride = null, setStart = false) => {
    const step = findStep(stepKey);
    if (!step) return;
    const words = wordsOverride || activeSet.words;
    if (!step.bonus && ladderPos.doneKeys.length === 0 && (setStart || stepKey === ladderPos.currentKey)) {
      sendCycle('cyc_start', activeSet.token);
    }
    setLadderStepKey(stepKey);
    if (step.kind === 'quiz') {
      const mode = canReadNow ? step.mode : (step.preReaderMode || step.mode);
      setCycleRun(true);
      quizFlow.startQuiz(null, mode, words, 'ladder', activeSet.words);
      return;
    }
    if (step.kind === 'flashcards') {
      // U3: English/Spanish newcomers left the first 10-card deck (10-31 read: en 29 starts → 7 decks
      // done, es 7 → 0; he 45 → 26), so their very first deck is the set's first 5 cards. The quizzes
      // after it still use all 10; Hebrew keeps the full deck.
      // Newcomers now meet the words in a quiz first (see quizFirst), so "first deck" = batch 0 still on step 0.
      const { batch: b0, stage: s0 } = cycleState(stats, canReadNow, activeSet.words);
      const shortFirst = lang !== 'he' && (stats.totalQuizzes || 0) <= 1 && b0 === 0 && s0 === 0;
      setCycleRun(true); setFocusedWords(shortFirst ? words.slice(0, FIRST_DECK) : words); navigate('flashcards'); return;
    }
    if (step.kind === 'letterfix') { navigate('letterFix'); return; }
    if (step.kind === 'sentence') { navigate('sentenceGap'); return; }
    if (step.kind === 'arcade') {
      // Mark-on-launch (cross-page completion isn't trackable in v1; g_lvl/g_cmp
      // beacons measure real play). Then a full navigation out of the SPA.
      completeLadderStep(stepKey, true);
      if (LADDER_TREAT) noteGameLaunch(step.game); // the Next card's "games played" (treatment only)
      const ids = words.map((w) => w.id).join(',');
      window.location.href = `/games/${step.game}/?words=${encodeURIComponent(ids)}&from=ladder`;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSet, ladderPos, canReadNow, quizFlow, navigate, lang, stats]);

  // Record a completed step; advance position; celebrate batch completion.
  const completeLadderStep = useCallback((stepKey, leaving = false) => {
    sendCycle('cyc_stage', `${activeSet.token}_${stepKey}`);
    setCycleRun(false);
    setFocusedWords(null);
    // A bonus step (spelling / sentence) is tallied and ticked, never part of the position.
    if (findStep(stepKey)?.bonus) {
      setBonusDone((cur) => (cur.includes(stepKey) ? cur : [...cur, stepKey]));
      if (!leaving) navigate('ladder');
      return;
    }
    if (activeSet.source === 'batch') {
      const { batch } = cycleState(stats, canReadNow, activeSet.words);
      if (stepKey === ladderPos.currentKey) {
        // the word order stays with the record: mixed for a cycle begun since 11-27, alphabetical for an older one
        const ord = cycleOrder(stats) === ORDER_MIX ? { ord: ORDER_MIX } : {};
        const v = LADDER_TREAT ? { v: CYCLE_V } : {}; // control: main's { batch, stage } record
        let next = advanceCycle(stats, canReadNow, activeSet.words);
        // Skip steps already done off-order (a newcomer's quiz-first launch lands in extraDone).
        while (!next.batchDone && extraDone.includes(ladderSteps[next.stage]?.key)) {
          next = advanceCycle({ ...stats, cycle: { batch: next.batch, stage: next.stage, ...v, ...ord } }, canReadNow, activeSet.words);
        }
        // doneDay: the home Next card suggests a new game after a batch finished today
        const doneDay = LADDER_TREAT && next.batchDone ? { doneDay: formatLocalDate(new Date()) } : {};
        const cycle = { batch: next.batch, stage: next.stage, ...v, ...ord, ...doneDay };
        // Saved at once (an arcade step leaves the SPA right after this). Another tab that got further keeps its place.
        const ahead = (c) => c && c !== stats.cycle && c.v === cycle.v
          && (c.batch > cycle.batch || (c.batch === cycle.batch && c.stage > cycle.stage));
        setStats((prev) => (ahead(prev.cycle) ? prev : { ...prev, cycle }));
        if (next.batchDone) {
          sendCycle('cyc_done', activeSet.token);
          setBatchDoneNum(batch + 1);
          navigate('batchComplete');
          return;
        }
      } else if (!ladderPos.doneKeys.includes(stepKey)) {
        setStats((prev) => noteOutOfOrder(prev, batch, stepKey));
      }
      if (!leaving) setPendingStart(true);
      return;
    }
    const done = [...new Set([...activeSet.done, stepKey])];
    const mine = (s) => s && s.ids.join() === activeSet.words.map((w) => w.id).join(); // not a set picked in another tab since
    setStats((prev) => (mine(prev.set) ? { ...prev, set: { ...prev.set, done } } : prev));
    if (ladderSteps.every((st) => done.includes(st.key))) { sendCycle('cyc_done', activeSet.token); navigate('ladder'); return; }
    if (!leaving) setPendingStart(true);
   
  }, [activeSet, ladderPos, stats, canReadNow, ladderSteps, extraDone, navigate, setStats]);

  useEffect(() => {
    if (!pendingStart) return;
    setPendingStart(false);
    const idx = ladderSteps.findIndex((st) => st.key === ladderPos.currentKey);
    const at = launchIdx(ladderSteps, idx, isFresh && ladderPos.doneKeys.length === 0);
    if (at !== idx) startLadderStep(ladderSteps[at].key, null, true);
    else if (ladderPos.currentKey) startLadderStep(ladderPos.currentKey);
    else navigate('ladder');
  }, [pendingStart, ladderPos, ladderSteps, isFresh, startLadderStep, navigate]);

  // Carry a topic page's topic into the first quiz once the child reaches the menu
  // (after create-player, or at once for a returning child).
  useEffect(() => {
    if (gameState !== 'menu' || !pendingTopic.current) return;
    const topic = pendingTopic.current;
    pendingTopic.current = null;
    const inTopic = WORDS.filter((w) => w.category === topic);
    const easy = inTopic.filter((w) => w.level === 'beginner');
    quizFlow.startQuiz(null, 'audio', easy.length >= 8 ? easy : inTopic, 'topic');
  }, [gameState, quizFlow]);

  // "Learn words" (?practice=<topic|mix>, utils/practice.js): five questions, missed words first. A device's very first quiz
  // keeps the newcomer rules of useQuizFlow (five of the best-answered words of the pool).
  const startPractice = (topic, skip = []) => {
    const pool = filterByKnownLetters(topic === 'mix' ? WORDS : WORDS.filter((w) => w.category === topic), activePlayer?.knownLetters);
    const easy = pool.filter((w) => w.level === 'beginner');
    const words = isFresh ? (easy.length >= 8 ? easy : pool) : pickPractice(topic, stats.wordProgress || {}, { words: pool, skip });
    setPracticeRun({ topic, words });
    quizFlow.startQuiz(null, canReadNow ? 'audio' : 'listen', words, 'topic');
  };
  // before the first paint of the menu, so the child sees the quiz open and not a menu that flashes by
  useLayoutEffect(() => {
    if (gameState !== 'menu' || !pendingPractice.current) return;
    const topic = pendingPractice.current;
    pendingPractice.current = null;
    startPractice(topic);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState]);
  const practiceNow = practiceRun && quizFlow.customWords === practiceRun.words ? practiceRun.topic : null;
  const practiceLook = !!practiceNow && PRACTICE_LOOK_STATES.has(gameState);
  useLayoutEffect(() => {
    // the menu that opens a round is never painted, so it keeps the class practice-first.js set
    if (gameState !== 'menu' || !pendingPractice.current) document.documentElement.classList.toggle('practice-look', practiceLook);
  }, [practiceLook, gameState]);

  // One word memory (src/utils/wordMemory.js): fold the game/page inbox into the
  // active player whenever the app knows who is playing. Guest answers (no player
  // yet, or a family outside the resume window) wait for a player who has done a
  // first quiz, so the newcomer flow is unchanged — or go at once when the child
  // tapped "words to review today". A review link lands on the short review.
  const activeId = playerRegistry?.activePlayerId || null;
  // Treatment arm only (ladder-next split): the control arm never folds the inbox, as on main.
  const foldWordInbox = useCallback((allowGuest) => {
    if (!LADDER_TREAT) return null;
    const inbox = loadWordInbox();
    if (!inbox.length || !activeId) return null;
    const { mine, keep } = splitInbox(inbox, { activeId, playerIds: (playerRegistry?.players || []).map((p) => p.id), allowGuest });
    if (keep.length === inbox.length) return null;
    const fold = (wp) => applyInboxEntries(wp || {}, mine, { knownIds: KNOWN_WORD_IDS });
    // the record first (saved at once), then the inbox: a closed tab can't lose answers
    const next = setStats((prev) => ({ ...prev, wordProgress: fold(prev.wordProgress) }));
    saveWordInbox(keep);
    return next;
  }, [activeId, playerRegistry, setStats]);

  // The short review: up to 10 of today's words. Readers get Daily Review (picture →
  // word); a pre-reader gets the same words as a listening run (TodayRun asks
  // "hear → picture" when canRead is false).
  const reviewRun = useRef(false);
  const openReview = useCallback((wp = stats.wordProgress) => {
    const words = reviewTodayWords(WORDS, wp || {}).slice(0, REVIEW_MAX);
    if (!words.length) return false;
    if (canReadNow) { navigate('dailyReview'); return true; }
    reviewRun.current = true;
    sendLearn('rvw', 'start');
    todayWords.current = words;
    navigate('today');
    return true;
  }, [stats.wordProgress, canReadNow, navigate]);

  // Today and the short review: each answer goes into the record as it is given (leaving early keeps it, and a game
  // answer folded in mid-run is never overwritten). Finishing the run adds only the streak and the daily goal.
  const saveRunAnswer = useCallback((wordId, correct, opts) => {
    setStats((prev) => ({ ...prev, wordProgress: updateWordSR(prev.wordProgress || {}, wordId, correct, opts) }));
  }, [setStats]);
  const finishRun = useCallback((results) => {
    setStats((prev) => updateDailyGoal(updateStreak(prev), results.answers?.length || results.total));
  }, [setStats]);

  useEffect(() => {
    if (!LADDER_TREAT || !activeId || NO_FOLD_STATES.has(gameState)) return;
    const wantReview = gameState === 'menu' && pendingReview.current;
    if (wantReview) pendingReview.current = false;
    const folded = foldWordInbox(wantReview || !isFresh);
    if (wantReview) openReview((folded || stats).wordProgress);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState, activeId]);

  // Another tab (a game left open) wrote the inbox: fold it here too. A hidden tab waits until it is looked at, so two
  // open app tabs don't both add the same answers.
  useEffect(() => {
    const fold = () => { if (document.visibilityState !== 'hidden' && !NO_FOLD_STATES.has(gameStateRef.current)) foldWordInbox(!isFresh); };
    const onStorage = (e) => { if (e.key === WORD_INBOX_KEY) fold(); };
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', fold);
    return () => { window.removeEventListener('storage', onStorage); document.removeEventListener('visibilitychange', fold); };
  }, [foldWordInbox, isFresh]);

  useEffect(() => {
    if (LADDER_TREAT && gameState === 'dailyReview') sendLearn('rvw', 'start');
    if (gameState !== 'today') reviewRun.current = false;
  }, [gameState]);
  // control arm: no review card (0) and main's due count / Daily Review words (getDueWords)
  const reviewCount = LADDER_TREAT ? reviewTodayCount(WORDS, stats.wordProgress || {}) : 0;

  // Reaching the menu by any route (bottom nav, browser back) ends a ladder run or a word-list run.
  useEffect(() => {
    if (gameState === 'menu' && (cycleRun || focusedWords)) { setCycleRun(false); setFocusedWords(null); }
  }, [gameState, cycleRun, focusedWords]);

  // Leaving the missed-word cards by any route (Back, bottom nav, Continue) forgets them.
  useEffect(() => {
    if (gameState !== 'flashcards' && teachWords) setTeachWords(null);
  }, [gameState, teachWords]);

  // Same words again: a ladder step reruns itself (not marked done); a free quiz keeps its words.
  const retrySameWords = () => {
    const same = quizFlow.quizWords.map(({ _distractors, ...w }) => w);
    if (cycleRun && ladderStepKey) startLadderStep(ladderStepKey, same);
    else quizFlow.startQuiz(quizFlow.selectedLevel, quizFlow.selectedMode, same, undefined, quizFlow.customWords);
  };

  // Back/quit from a step. A ladder step returns to the ladder: focusedWords is
  // also the personal-list marker, so a stale ladder set used to send kids to
  // the My Word List editor. A personal-list run returns to the list.
  const leaveScreen = useCallback(() => {
    if (cycleRun) { setCycleRun(false); setFocusedWords(null); navigate('ladder', 'back'); return; }
    focusedWords ? navigate('personalList', 'back') : navigate('menu', 'back');
  }, [cycleRun, focusedWords, navigate]);

  // Per-step repeats: rerun the SAME step with a different or bigger draw.
  const repeatLadderStep = useCallback((kind) => {
    const words = repeatSet(activeSet.words, activeSet.source, {
      kind, stats, knownLetters: klNow, seed: sessionSeed + 7,
    });
    startLadderStep(ladderStepKey, words);
   
  }, [activeSet, ladderStepKey, stats, klNow, sessionSeed, startLadderStep]);

  // Letter Fix / Sentence Gap results → per-word spelling tallies (Know vs Spell map).
  const handleSpellingResult = useCallback((wordId, ok) => {
    setStats((prev) => {
      const cur = prev.spelling?.[wordId] || { ok: 0, no: 0 };
      return { ...prev, spelling: { ...(prev.spelling || {}), [wordId]: { ok: cur.ok + (ok ? 1 : 0), no: cur.no + (ok ? 0 : 1) } } };
    });
  }, [setStats]);

  const handleLightningFinish = useCallback((solves) => {
    const mode = quizFlow.selectedMode;
    setStats(prev => {
      const arcade = { ...(prev.arcade || {}) };
      const lightningBest = { ...(arcade.lightningBest || {}) };
      if (mode) lightningBest[mode] = Math.max(lightningBest[mode] || 0, solves);
      arcade.lightningBest = lightningBest;
      arcade.lightningRounds = (arcade.lightningRounds || 0) + 1;
      return { ...prev, arcade };
    });
    analytics.featureUse('lightning_round');
  }, [quizFlow.selectedMode, setStats]);

  const { cancelStart } = quizFlow;
  const resetToMenu = useCallback(() => {
    cancelStart(); // the loading screen's Cancel: the quiz must not open later
    navigate('menu', 'back');
  }, [navigate, cancelStart]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode(d => {
      saveDarkMode(!d);
      return !d;
    });
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled(s => {
      saveSoundEnabled(!s);
      return !s;
    });
  }, []);

  const handleOnboardingComplete = useCallback(() => {
    setStats(prev => {
      const updated = { ...prev, hasSeenOnboarding: true };
      return updated;
    });
    analytics.onboardingComplete();
    navigate('menu');
  }, [navigate, setStats]);

  const handleLanguageSelect = useCallback((lang) => {
    setStats(prev => ({ ...prev, uiLanguage: lang }));
  }, [setStats]);

  // The browser's Back during a run = the in-app quit: the answers so far are saved, a loading quiz never opens.
  const quizQuit = useRef(null); // the running quiz's own quit (hooks/useQuizState.js)
  const leaveRun = useRef(null);
  leaveRun.current = () => {
    cancelStart();
    quizQuit.current?.();
    setCycleRun(false);
  };

  // Detect hash routes: #quiz/{mode}/{ids}, #words/{ids} (#admin removed 11-22, audit A090)
  useEffect(() => {
    const checkHash = async () => {
      const hash = window.location.hash;
      const quizMatch = hash.match(/^#quiz\/(image|word)\/(.+)$/);
      if (quizMatch) {
        clearHash();
        const mode = quizMatch[1];
        const ids = quizMatch[2].split(',');
        const { getWordById } = await import('./data/words');
        const words = ids.map(id => getWordById(id)).filter(Boolean);
        if (words.length >= 4) {
          setFocusedWords(words);
          quizFlow.startQuiz(null, mode, words, 'shared');
        }
        return;
      }
      const wordsMatch = hash.match(/^#words\/(.+)$/);
      if (wordsMatch) {
        clearHash();
        const ids = wordsMatch[1].split(',');
        const { getWordById } = await import('./data/words');
        const words = ids.map(id => getWordById(id)).filter(Boolean);
        if (words.length > 0) {
          setSharedWords(words);
          setFocusedWords(words);
          setGameState('personalList');
          renameScreen('personalList', STATE_TO_PATH.personalList);
        }
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, [quizFlow]);

  // Browser history: popstate listener + initial state
  useEffect(() => {
    // Set initial URL to match current state
    startHistory(gameState, STATE_TO_PATH[gameState]);

    const handlePopState = (e) => {
      if (ownPop()) return; // our own step back: the screen is already the right one
      leaveRun.current();
      let to = e.state?.gameState;
      if (!to) {
        // An entry the app didn't write: derive the screen from the URL path
        to = PATH_TO_STATE[window.location.pathname];
        if (!to) return;
        if (to === 'menu' && !loadPlayerRegistry()?.players?.length) to = 'landing';
        renameScreen(to);
      } else if (!STATE_TO_PATH[to]) {
        // Forward into a run that is over: stay on the screen it was opened from
        to = screenBelow() || 'menu';
        leaveDeadEntry();
      }
      gameStateRef.current = to;
      setGameState(to);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Assessment removed — levels unlock via quiz scores (7+/10)

  // ---- Returning home "Next" card (null on a first visit = today's Menu) ----
  const onMenu = gameState === 'menu';
  const homeNext = useMemo(() => {
    if (!returningHome || !onMenu) return null;
    const order = cycleOrder(stats);
    const words = batchWords(stats.cycle?.batch ?? 0, klNow, order);
    const { batch, stage } = cycleState(stats, canReadNow, words);
    const pathDone = batch >= batchCount(klNow);
    const steps = midSet ? midSet.steps : stepsFor(canReadNow, words);
    const idx = launchIdx(steps, midSet ? midSet.idx : Math.min(stage, steps.length - 1), isFresh);
    const doneToday = stats.cycle?.doneDay === formatLocalDate(new Date()) && !nextGameTappedToday();
    const missed = missedWords(stats.wordProgress, WORDS, visitStart.current);
    const newGame = nextNewGame(playedGames(), canReadNow);
    const next = pickNext({ player: activePlayer, missed, pathDone, batchDoneToday: doneToday, newGame });
    return {
      next,
      learned: learnedCount(stats),
      name: activePlayer?.name || '',
      gameName: next.kind === 'game' ? gameName(next.game) : '',
      isNew: next.kind === 'path' && (stats.totalQuizzes || 0) === 0 && batch === 0 && stage === 0 && !midSet?.idx,
      path: {
        num: batch + 1, label: batchLabel(batch, klNow, order), step: idx + 1, total: steps.length,
        // keys, not text: the he/es strings load after this memo
        modeKey: steps[idx]?.labelKey, setKey: midSet?.set.labelKey || (starterFirst ? 'ladderSetStarter' : ''),
      },
    };
  }, [returningHome, onMenu, stats, klNow, canReadNow, activePlayer, isFresh, starterFirst, midSet]);
  const nextKind = homeNext?.next.kind;
  useEffect(() => { if (nextKind) nextTally(`see_${nextKind}`, { once: true }); }, [nextKind]);
  const homeNextActions = homeNext && {
    ...homeNext,
    onNext: () => {
      const { next } = homeNext;
      nextTally(`next_${next.kind}`);
      if (next.kind === 'mreq') quizFlow.startQuiz(null, canReadNow ? 'audio' : 'listen', next.words, 'missed');
      else if (next.kind === 'game') noteNextGameTap(next.game); // the card is a link to the game page
      else continueLadder(true);
    },
    onNotMe: () => { sendLearn('mreq_notme', 'tap'); setShowProfilePicker(true); },
    onOpenPath: () => continueLadder(false),
  };

  const renderState = () => {
    switch (gameState) {
      case 'landing':
        return (
          <LandingPage
            lang={lang}
            onLanguageStart={(selectedLang) => {
              handleLanguageSelect(selectedLang);
              const next = playerRegistry?.players?.length ? 'menu' : 'playerCreate';
              if (selectedLang !== 'en') {
                loadLocale(selectedLang).then(() => navigate(next));
              } else {
                navigate(next);
              }
            }}
            onPrivacy={() => navigate('privacy')}
            onTerms={() => navigate('terms')}
            onOpenSpotlightWord={(w) => {
              // Keep the interface language: a Hebrew/Spanish landing must not
              // jump to the English static word page. With a player we open the
              // word in-app; a first visit starts the app in that language
              // (English first visits keep the static page — same language).
              const hasPlayers = !!playerRegistry?.players?.length;
              if (!hasPlayers && lang === 'en') { window.location.href = `/vocabulary/${w.category}/${w.id}/`; return; }
              handleLanguageSelect(lang);
              const go = () => { if (hasPlayers) { setCheckWord(w); navigate('wordCheck'); } else navigate('playerCreate'); };
              if (lang !== 'en') loadLocale(lang).then(go); else go();
            }}
            onSelectLanguage={(l) => { handleLanguageSelect(l); if (l !== 'en') loadLocale(l); }}
          />
        );

      case 'playerCreate':
        return (
          <PlayerCreate
            lang={lang}
            onCreatePlayer={handleCreatePlayer}
            first={!playerRegistry?.players?.length}
            onBack={playerRegistry?.players.length > 0 ? () => navigate('playerSelect', 'back') : () => navigate('landing', 'back')}
          />
        );

      case 'playerSelect':
        return (
          <PlayerSelect
            players={playerRegistry?.players || []}
            activePlayerId={playerRegistry?.activePlayerId}
            lang={lang}
            onSelectPlayer={handleSelectPlayer}
            onManage={() => navigate('playerManage')}
            onAddPlayer={() => navigate('playerCreate')}
          />
        );

      case 'playerManage':
        return (
          <PlayerManage
            players={playerRegistry?.players || []}
            lang={lang}
            onUpdatePlayer={handleUpdatePlayer}
            onResetPlayer={handleResetPlayer}
            onDeletePlayer={wrappedDeletePlayer}
            onAddPlayer={() => navigate('playerCreate')}
            onBack={() => navigate('menu', 'back')}
          />
        );

      case 'onboarding':
        return (
          <Onboarding
            onComplete={handleOnboardingComplete}
            activePlayer={activePlayer}
            lang={lang}
          />
        );

      case 'menu':
        return (
          <Menu
            stats={stats}
            darkMode={darkMode}
            soundEnabled={soundEnabled}
            lang={lang}
            activePlayer={activePlayer}
            playerCount={playerRegistry?.players.length || 0}
            dueCount={LADDER_TREAT ? reviewCount : getDueWords(WORDS, stats.wordProgress || {}).length}
            todayCount={TODAY_SIZE}
            onNavigate={navigate}
            onQuickStart={() => quizFlow.startQuiz('beginner', 'listen', null, 'quick')}
            onContinueCycle={() => continueLadder(true)}
            homeNext={homeNextActions}
            onPickTopic={(topic) => {
              // a topic from the mastery map: its words not yet known first (the quiz picks 10 by spaced repetition)
              const inTopic = filterByKnownLetters(WORDS.filter((w) => w.category === topic), activePlayer?.knownLetters);
              const open = inTopic.filter((w) => (KNOWN_TREAT ? !isKnownCard(stats.wordProgress?.[w.id]) : stats.wordMap?.[w.id]?.s !== 2));
              quizFlow.startQuiz(null, 'audio', open.length >= 4 ? open : inTopic, 'map');
            }}
            cycleInfo={(() => {
              const kl = activePlayer?.knownLetters;
              const order = cycleOrder(stats);
              const { batch, stage } = cycleState(stats, canReadNow, batchWords(stats.cycle?.batch ?? 0, kl, order));
              return {
                batch, stage: midSet ? midSet.idx : stage,
                label: batchLabel(batch, kl, order),
                stages: midSet ? midSet.steps.length : ladderSteps.length,
                mastered: masteredCount(stats),
                totalBatches: batchCount(kl),
                isNew: (stats.totalQuizzes || 0) === 0 && batch === 0 && stage === 0 && !midSet?.idx,
                setKey: midSet?.set.labelKey || (starterFirst ? 'ladderSetStarter' : ''),
              };
            })()}
            onToggleDark={toggleDarkMode}
            onToggleSound={toggleSound}
            onOpenProfilePicker={() => setShowProfilePicker(true)}
            onSelectLanguage={(l) => { handleLanguageSelect(l); if (l !== 'en') loadLocale(l); }}
            onOpenSpotlightWord={(w) => { setCheckWord(w); navigate('wordCheck'); }}
          />
        );

      case 'levelSelect':
        return (
          <LevelSelect
            stats={stats}
            lang={lang}
            canRead={activePlayer?.canRead ?? true}
            knownLetters={activePlayer?.knownLetters}
            onChangeLetters={activePlayer ? (letters) => handleUpdatePlayer(activePlayer.id, { knownLetters: letters }) : undefined}
            onStartQuiz={(level, mode) => {
              quizFlow.startQuiz(level, mode, null, 'menu');
            }}
            onBack={() => navigate('menu', 'back')}
          />
        );

      case 'loading':
        return (
          <LoadingScreen
            progress={quizFlow.loadingProgress}
            lang={lang}
            failed={quizFlow.loadFailed}
            onRetry={quizFlow.retryQuiz}
            onCancel={resetToMenu}
          />
        );

      case 'imageQuiz':
        return (
          <ImageQuiz
            words={quizFlow.quizWords}
            lang={lang}
            wordProgress={stats.wordProgress}
            soundEnabled={soundEnabled}
            onToggleSound={toggleSound}
            onComplete={quizFlow.handleQuizComplete}
            onAnswer={quizFlow.handleQuizAnswer}
            quitRef={quizQuit}
          />
        );

      case 'wordQuiz':
        return (
          <WordQuiz
            words={quizFlow.quizWords}
            lang={lang}
            wordProgress={stats.wordProgress}
            soundEnabled={soundEnabled}
            onToggleSound={toggleSound}
            onComplete={quizFlow.handleQuizComplete}
            onAnswer={quizFlow.handleQuizAnswer}
            quitRef={quizQuit}
          />
        );

      case 'audioQuiz':
        return (
          <AudioQuiz
            words={quizFlow.quizWords}
            lang={lang}
            wordProgress={stats.wordProgress}
            firstQuiz={!stats.totalQuizzes && !Object.keys(stats.wordProgress || {}).length}
            soundEnabled={soundEnabled}
            onToggleSound={toggleSound}
            onComplete={quizFlow.handleQuizComplete}
            onAnswer={quizFlow.handleQuizAnswer}
            quitRef={quizQuit}
          />
        );

      case 'listenMatchQuiz':
        return (
          <ListenMatchQuiz
            words={quizFlow.quizWords}
            lang={lang}
            wordProgress={stats.wordProgress}
            soundEnabled={soundEnabled}
            onToggleSound={toggleSound}
            onComplete={quizFlow.handleQuizComplete}
            onAnswer={quizFlow.handleQuizAnswer}
            quitRef={quizQuit}
          />
        );

      case 'finished':
        return (
          <ResultScreen
            // Asked after each of the first 3 quizzes only — an offer, not a nag.
            namePrompt={activePlayer?.autoName && (stats.totalQuizzes || 0) <= 3 ? {
              onSave: (name) => {
                handleUpdatePlayer(activePlayer.id, { name, autoName: false });
                sendLearn('onb', 'name_later');
              },
            } : null}
            results={quizFlow.quizResults}
            stats={stats}
            lang={lang}
            level={quizFlow.selectedLevel}
            mode={quizFlow.selectedMode}
            canRead={activePlayer?.canRead ?? true}
            cycleNext={(() => {
              if (!cycleRun || quizFlow.quizResults?.quit || !ladderStepKey) return null;
              if (findStep(ladderStepKey)?.bonus) {
                return { label: t('ladderStepDone', lang), icon: 'check', onClick: () => completeLadderStep(ladderStepKey) };
              }
              // the step completeLadderStep opens next: the first one not done once this one is
              const nextStep = ladderSteps.find((st) => st.key !== ladderStepKey && !ladderPos.doneKeys.includes(st.key));
              const willFinish = !nextStep && activeSet.source === 'batch';
              const label = willFinish ? t('cycleFinishBatch', lang)
                : nextStep ? t('cycleNextStage', lang, { mode: t(nextStep.labelKey, lang) })
                : t('ladderStepDone', lang);
              const icon = willFinish ? 'party' : nextStep ? 'arrow' : 'check';
              return { label, icon, onClick: () => completeLadderStep(ladderStepKey) };
            })()}
            cycleRepeats={cycleRun && !quizFlow.quizResults?.quit ? [
              { label: t('ladderAgainDifferent', lang), onClick: () => repeatLadderStep('different') },
              { label: t('ladderAgainMore', lang), onClick: () => repeatLadderStep('more') },
            ] : null}
            onPlayAgain={practiceNow ? () => startPractice(practiceNow, quizFlow.quizWords.map((w) => w.id))
              : () => quizFlow.startQuiz(quizFlow.selectedLevel, quizFlow.selectedMode, quizFlow.customWords, 'again')}
            practice={practiceNow ? { gamesHref: practiceNow === 'mix' ? allGames(lang) : topicPath(practiceNow, lang), allHref: allGames(lang) } : null}
            onRetrySame={quizFlow.quizWords.length > 0 && !quizFlow.quizResults?.quit ? retrySameWords : undefined}
            // A child who has not passed a quiz yet sees the missed words before trying again (12-22: the retry of a
            // failed first quiz was harder, because it hides the printed word, and taught nothing).
            onLearnMissed={(() => {
              if (quizFlow.quizResults?.quit || hasPassedQuiz(stats)) return undefined;
              const missedIds = new Set((quizFlow.quizResults?.answers || []).filter((a) => !a.correct).map((a) => a.wordId));
              const missed = quizFlow.quizWords.filter((w) => missedIds.has(w.id)).map(({ _distractors, ...w }) => w);
              return missed.length ? () => { setTeachWords(missed); navigate('flashcards'); } : undefined;
            })()}
            onMenu={() => { if (cycleRun) { setCycleRun(false); setFocusedWords(null); navigate('menu', 'back'); } else leaveScreen(); }}
            onLightning={quizFlow.quizWords.length > 0 ? () => navigate('lightning') : undefined}
            // a ladder step keeps its one next step; a free quiz offers the short review
            reviewCount={cycleRun ? 0 : reviewCount}
            onReview={openReview}
          />
        );

      case 'ladder':
        return (
          <LadderMap
            lang={lang}
            canRead={canReadNow}
            setWords={activeSet.words}
            setLabel={activeSet.labelParts ? t(activeSet.labelParts.label ? 'cycleBatchTitle' : 'cycleBatchTitleNum', lang, activeSet.labelParts) : t(activeSet.labelKey, lang)}
            currentStepKey={ladderPos.currentKey}
            doneKeys={ladderPos.doneKeys}
            bonusSteps={bonusSteps}
            bonusDoneKeys={bonusDone}
            onStartStep={startLadderStep}
            onPickSet={() => navigate('setPicker')}
            onBack={() => navigate('menu', 'back')}
          />
        );

      case 'setPicker':
        return (
          <SetPicker
            lang={lang}
            onPick={(source, letters) => openLadder(source, letters)}
            onBack={() => navigate('ladder', 'back')}
          />
        );

      case 'letterFix': {
        const lfStep = findStep(ladderStepKey);
        return (
          <LetterFix
            words={activeSet.words}
            mode={lfStep?.mode || 'easy'}
            lang={lang}
            onResult={handleSpellingResult}
            // its timer can fire just after the child left (Back on the last word): not a finished step then
            onComplete={() => { if (gameStateRef.current === gameState) completeLadderStep(ladderStepKey); }}
            onBack={() => navigate('ladder', 'back')}
          />
        );
      }

      case 'sentenceGap':
        return (
          <SentenceGap
            words={activeSet.words}
            lang={lang}
            onResult={handleSpellingResult}
            // its timer can fire just after the child left (Back on the last word): not a finished step then
            onComplete={() => { if (gameStateRef.current === gameState) completeLadderStep(ladderStepKey); }}
            onBack={() => navigate('ladder', 'back')}
          />
        );

      case 'batchComplete':
        return (
          <BatchComplete
            stats={stats}
            lang={lang}
            batchJustDone={batchDoneNum || 1}
            onNextBatch={() => openLadder('batch', null, true)}
            reviewCount={reviewCount}
            onReview={openReview}
            onBackToMenu={() => navigate('menu', 'back')}
          />
        );

      case 'lightning':
        return (
          <LightningRound
            words={quizFlow.quizWords}
            mode={quizFlow.selectedMode}
            level={quizFlow.selectedLevel}
            knownLetters={activePlayer?.knownLetters}
            lang={lang}
            best={stats.arcade?.lightningBest?.[quizFlow.selectedMode] || 0}
            onFinish={handleLightningFinish}
            onExit={() => navigate('finished', 'back')}
          />
        );

      case 'letterPath':
        return (
          <LetterPath
            stats={stats}
            lang={lang}
            onPracticeLetter={(letter, words) => { sendLearn('letter', letter.toLowerCase()); quizFlow.handleStartPersonalQuiz(words, 'listen', 'letter'); }}
            onBack={() => navigate('menu', 'back')}
          />
        );

      case 'wordCheck':
        return (
          <WordCheck
            word={checkWord || learnWords?.[0]}
            lang={lang}
            canRead={activePlayer?.canRead ?? true}
            onDone={() => { setCheckWord(null); navigate('menu', 'back'); }}
          />
        );

      case 'learning':
        return (
          <LearnMode
            stats={stats}
            lang={lang}
            canRead={activePlayer?.canRead ?? true}
            knownLetters={activePlayer?.knownLetters}
            words={learnWords}
            onBack={() => { setLearnWords(null); focusedWords ? navigate('personalList', 'back') : navigate('menu', 'back'); }}
          />
        );

      case 'flashcards':
        return (
          <FlashcardMode
            stats={stats}
            lang={lang}
            canRead={activePlayer?.canRead ?? true}
            knownLetters={activePlayer?.knownLetters}
            words={teachWords || focusedWords}
            onUpdateStats={setStats}
            onBack={leaveScreen}
            onComplete={teachWords ? retrySameWords : cycleRun && ladderStepKey === 'fc' ? () => completeLadderStep('fc') : undefined}
            onReach={!teachWords && cycleRun && ladderStepKey === 'fc' ? (item) => sendLearn('fcr', item) : undefined}
          />
        );

      case 'badges':
        return (
          <BadgesView
            stats={stats}
            lang={lang}
            onBack={() => navigate('menu', 'back')}
          />
        );

      case 'progress':
        return (
          <ProgressDashboard
            stats={stats}
            lang={lang}
            onBack={() => navigate('menu', 'back')}
          />
        );

      case 'personalList':
        return (
          <PersonalWordList
            lang={lang}
            onStartQuiz={(words, mode) => { setFocusedWords(words); quizFlow.handleStartPersonalQuiz(words, mode, 'mywords'); }}
            onLearn={(words) => { setFocusedWords(words); setLearnWords(words); navigate('learning'); }}
            onFlashcard={(words) => { setFocusedWords(words); navigate('flashcards'); }}
            onBack={() => { setSharedWords(null); setFocusedWords(null); navigate('menu', 'back'); }}
            initialWords={sharedWords || focusedWords}
          />
        );

      case 'learningPath':
        return (
          <LearningPath
            stats={stats}
            lang={lang}
            onBack={() => navigate('menu', 'back')}
            onStartLesson={(words) => quizFlow.handleStartPersonalQuiz(filterByKnownLetters(words, activePlayer?.knownLetters), 'image', 'learn')}
            onLearnLesson={(words) => { setLearnWords(filterByKnownLetters(words, activePlayer?.knownLetters)); navigate('learning'); }}
          />
        );

      case 'today':
        if (!todayWords.current) {
          todayWords.current = pickTodayWords(filterByKnownLetters(WORDS, activePlayer?.knownLetters), stats.wordProgress || {}, { unlockedLevels: stats.unlockedLevels });
        }
        return (
          <TodayRun
            words={todayWords.current}
            stats={stats}
            lang={lang}
            canRead={activePlayer?.canRead ?? true}
            onAnswer={saveRunAnswer}
            onComplete={(results) => {
              if (reviewRun.current) sendLearn('rvw', 'done'); // a pre-reader's review run
              finishRun(results);
            }}
            onBack={() => navigate('menu', 'back')}
          />
        );

      case 'dailyReview':
        return (
          <DailyReview
            words={LADDER_TREAT ? reviewTodayWords(WORDS, stats.wordProgress || {}) : getDueWords(WORDS, stats.wordProgress || {})}
            stats={stats}
            lang={lang}
            canRead={activePlayer?.canRead ?? true}
            onAnswer={saveRunAnswer}
            onComplete={(results) => {
              if (LADDER_TREAT) sendLearn('rvw', 'done');
              finishRun(results);
            }}
            onBack={() => navigate('menu', 'back')}
          />
        );

      case 'parentDashboard':
        return (
          <ParentDashboard
            players={playerRegistry?.players || []}
            activePlayer={activePlayer}
            onUpdatePlayer={handleUpdatePlayer}
            lang={lang}
            showInstallBanner={showInstallBanner}
            isIOS={isIOS}
            onInstall={handleInstall}
            onDismissInstall={dismissInstall}
            onBack={() => navigate('menu', 'back')}
          />
        );

      case 'privacy':
        return (
          <PrivacyPolicy lang={lang} onBack={() => navigate(legalReturnRef.current, 'back')} />
        );

      case 'terms':
        return (
          <TermsOfService lang={lang} onBack={() => navigate(legalReturnRef.current, 'back')} />
        );

      default:
        return null;
    }
  };

  return (
    <div className="app-bg min-h-screen pb-safe">
      {/* No confetti over a low score (a badge can land on a 2/10 quiz). */}
      <Confetti active={showConfetti && !(gameState === 'finished' && quizFlow.quizResults?.total > 0
        && quizFlow.quizResults.score / quizFlow.quizResults.total < 0.5)} />
      <a href="#main-content" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); /* no history entry: it read as Back */ }}
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded-lg focus:text-sm focus:font-semibold">
        {t('skipToContent', lang)}
      </a>
      {isOffline && (
        <div className="bg-amber-100 text-amber-800 text-center text-sm py-2 px-4 font-medium" role="alert">
          {t('offlineMessage', lang)}
        </div>
      )}
      {storageFull && (
        <div className="bg-rose-100 text-rose-800 text-center text-sm py-2 px-4 font-medium flex items-center justify-center gap-2" role="alert">
          {t('storageFull', lang)}
          <button onClick={() => setStorageFull(false)} className="underline font-semibold">&times;</button>
        </div>
      )}
      <main id="main-content" ref={mainRef} tabIndex={-1} className={`max-w-lg md:max-w-2xl mx-auto px-4 py-6 outline-hidden`}>
        <Suspense fallback={<SuspenseFallback lang={lang} />}>
          <ErrorBoundary key={gameState} onReset={resetToMenu} lang={lang}>
            {cycleRun && LADDER_STRIP_STATES.has(gameState) && (
              <LadderStrip
                lang={lang}
                steps={ladderSteps}
                currentKey={ladderStepKey}
                doneKeys={ladderPos.doneKeys}
                onOpen={() => { setCycleRun(false); setFocusedWords(null); navigate('ladder'); }}
              />
            )}
            <PracticeLookContext.Provider value={practiceLook}>{renderState()}</PracticeLookContext.Provider>
          </ErrorBoundary>
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <UpdatePrompt lang={lang} />
      </Suspense>
      <Suspense fallback={null}>
        <ProfilePicker
          open={showProfilePicker}
          onClose={() => setShowProfilePicker(false)}
          players={playerRegistry?.players || []}
          activePlayerId={playerRegistry?.activePlayerId}
          lang={lang}
          onSwitch={(id) => { setShowProfilePicker(false); handleSelectPlayer(id); }}
          onAdd={() => { setShowProfilePicker(false); navigate('playerCreate'); }}
          onDelete={wrappedDeletePlayer}
        />
      </Suspense>
    </div>
  );
}
