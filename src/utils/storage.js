/** @module storage — localStorage persistence for user stats, player profiles, and preferences */
import { migrateWordProgress, WP_V } from './spaced-repetition';
import { migrateLadder } from './learningCycle';

const LEGACY_STATS_KEY = 'childrendoenglish-stats';
const PLAYERS_KEY = 'childrendoenglish-players';
const PLAYER_PREFIX = 'childrendoenglish-player-';
const DARK_KEY = 'childrendoenglish-dark';
const SOUND_KEY = 'childrendoenglish-sound';
const LAST_ACTIVE_KEY = 'childrendoenglish-last-active';
// A cold start inside this window after the last in-app activity resumes the
// active player instead of asking "who's playing?" again. The arcade games are
// separate static pages, so coming back from one IS a cold start — without
// this, every game exit re-asked (owner report 2026-10-10). Two hours keeps a
// shared family tablet asking again by the next sitting; switching profiles
// is still one tap on the menu.
export const RESUME_WINDOW_MS = 2 * 60 * 60 * 1000;

/** @returns {Stats} Default stats object with all fields initialized */
const getDefaultStats = () => ({
  totalQuizzes: 0,
  bestScores: { beginner: 0, intermediate: 0, advanced: 0 },
  badges: [],
  unlockedLevels: ['beginner'],
  wordProgress: {},        // { [wordId]: { lastSeen, interval, correct, wrong, rd, known, ud, li } } (spaced-repetition.js)
  wpV: WP_V,               // wordProgress schema: 2 = known on two days; a saved blob without it is migrated on load
  dailyGoal: { date: null, wordsReviewed: 0 },
  currentStreak: 0,
  longestStreak: 0,
  lastActiveDate: null,
  hasSeenOnboarding: false,
  uiLanguage: 'en',        // 'en' | 'he'
  quizHistory: [],          // [{ date, mode, level, score, total }]
  arcade: {                 // kidsdomath-crossover arcade layer
    bestByMode: {},         // { [mode]: best combo score }
    lightningBest: {},      // { [mode]: best lightning solves }
    lightningRounds: 0,     // total lightning rounds played
    categoriesTried: [],    // distinct word categories seen in completed quizzes
    modesPlayed: [],        // distinct quiz modes completed
  },
});

const generateId = () => 'player_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

// --- Player Registry ---

// In-memory copy for the visit: when browser storage is blocked (locked-down Chromebooks, some
// private modes: getItem/setItem throw) a child can still create a player and play this visit.
// localStorage stays the source of truth whenever it works.
let memRegistry = null;
let storageBlocked = false; // set once a storage read/write throws; the memory copy is used only then
const memStats = {};

/** Load the player registry, auto-migrating from legacy single-player format if needed. */
// Real learning in a stats blob (vs. just a saved language preference).
const hasProgress = (s) => !!(s && (s.totalQuizzes > 0 || Object.keys(s.wordProgress || {}).length || (s.badges || []).length));

const readJSON = (key) => {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
};

// Until 2026-10-21 the pre-player language pick (saved to the legacy key)
// was "migrated" into an empty 'Player 1' the moment the first real player
// was created — every new family got a stranger profile and the "who's
// playing?" picker on return. Drop that phantom: migrated shape, never played,
// never the active player.
const dropPhantomPlayer = (registry) => {
  if (!registry?.players || registry.players.length < 2) return registry;
  const players = registry.players.filter((p) => !(
    p.name === 'Player 1' && p.avatar === '⭐' && p.id !== registry.activePlayerId
    && !hasProgress(readJSON(PLAYER_PREFIX + p.id))
  ));
  if (players.length === registry.players.length) return registry;
  registry.players.forEach((p) => {
    if (!players.includes(p)) { try { localStorage.removeItem(PLAYER_PREFIX + p.id); } catch { /* ignore */ } }
  });
  const healed = { ...registry, players };
  savePlayerRegistry(healed);
  return healed;
};

export const loadPlayerRegistry = () => {
  try {
    const saved = localStorage.getItem(PLAYERS_KEY);
    if (saved) return dropPhantomPlayer(JSON.parse(saved));
  } catch (e) {
    storageBlocked = true;
    console.warn('Failed to load player registry:', e);
  }

  // Check for legacy stats that need migration — only real pre-multiplayer
  // progress; a bare language preference saved before the first player is not one.
  try {
    const legacy = localStorage.getItem(LEGACY_STATS_KEY);
    if (legacy && hasProgress(JSON.parse(legacy))) {
      const id = generateId();
      const registry = {
        schemaVersion: 2,
        activePlayerId: id,
        players: [
          { id, name: 'Player 1', avatar: '⭐', canRead: true, createdAt: new Date().toISOString() },
        ],
      };
      // Copy old stats to new per-player key
      localStorage.setItem(PLAYER_PREFIX + id, legacy);
      savePlayerRegistry(registry);
      // Keep old key as backup (don't delete)
      return registry;
    }
  } catch (e) {
    console.warn('Failed to migrate legacy stats:', e);
  }

  return storageBlocked ? memRegistry : null; // storage blocked: the in-memory registry of this visit; null on first-ever use
};

export const savePlayerRegistry = (registry) => {
  memRegistry = registry;
  try {
    localStorage.setItem(PLAYERS_KEY, JSON.stringify(registry));
  } catch (e) {
    storageBlocked = true;
    console.warn('Failed to save player registry:', e);
  }
};

export const addPlayer = (name, avatar, canRead, autoName = false) => {
  const registry = loadPlayerRegistry() || {
    schemaVersion: 2,
    activePlayerId: null,
    players: [],
  };
  const id = generateId();
  const player = { id, name, avatar, canRead, createdAt: new Date().toISOString() };
  if (autoName) player.autoName = true; // play-first: default name, offered a rename after the first quiz
  registry.players.push(player);
  if (!registry.activePlayerId) registry.activePlayerId = id;
  // Initialize empty stats for new player
  memStats[id] = getDefaultStats();
  try {
    localStorage.setItem(PLAYER_PREFIX + id, JSON.stringify(getDefaultStats()));
  } catch (e) {
    storageBlocked = true;
    console.warn('Failed to init player stats:', e);
  }
  savePlayerRegistry(registry);
  return id;
};

// where a player goes on in each game (public/games/go-on.js); '' = played here before there was a player
const forgetPlaces = (id, only) => {
  try {
    const all = JSON.parse(localStorage.getItem('cde_go') || 'null');
    if (!all) return;
    delete all[id];
    if (only) delete all[''];
    localStorage.setItem('cde_go', JSON.stringify(all));
  } catch { /* storage blocked: nothing was kept */ }
};

export const removePlayer = (id) => {
  const registry = loadPlayerRegistry();
  if (!registry) return;
  forgetPlaces(id, registry.players.length === 1);
  registry.players = registry.players.filter(p => p.id !== id);
  delete memStats[id];
  try {
    localStorage.removeItem(PLAYER_PREFIX + id);
    // the last player gone: the pre-player record (the backup of a migrated player) goes too
    if (!registry.players.length) localStorage.removeItem(LEGACY_STATS_KEY);
  } catch { /* ignore */ }
  saveWordInbox(loadWordInbox().filter((e) => e.p !== id));
  if (registry.activePlayerId === id) {
    registry.activePlayerId = registry.players[0]?.id || null;
  }
  savePlayerRegistry(registry);
};

export const resetPlayerProgress = (id) => {
  forgetPlaces(id, loadPlayerRegistry()?.players?.length === 1);
  // a reset clears the learning, not the interface language
  const fresh = { ...getDefaultStats(), uiLanguage: loadStats(id).uiLanguage };
  memStats[id] = fresh;
  try {
    localStorage.setItem(PLAYER_PREFIX + id, JSON.stringify(fresh));
  } catch (e) {
    console.warn('Failed to reset player progress:', e);
  }
  // a reset also forgets that player's not-yet-folded game/page answers
  saveWordInbox(loadWordInbox().filter((e) => e.p !== id));
};

export const updatePlayerProfile = (id, updates) => {
  const registry = loadPlayerRegistry();
  if (!registry) return;
  const player = registry.players.find(p => p.id === id);
  if (!player) return;
  if (updates.name !== undefined) {
    player.name = updates.name;
    if (updates.autoName === undefined) delete player.autoName; // renamed anywhere = named
  }
  if (updates.avatar !== undefined) player.avatar = updates.avatar;
  if (updates.canRead !== undefined) player.canRead = updates.canRead;
  if (updates.knownLetters !== undefined) player.knownLetters = updates.knownLetters;
  if (updates.autoName !== undefined) player.autoName = updates.autoName;
  savePlayerRegistry(registry);
};

// --- Stats (now per-player) ---

// A saved blob is migrated BEFORE the defaults are merged in (the defaults carry the current wpV, which would otherwise
// hide an old blob from the migration): its words, then its place on the ladder, which depends on whether this player reads.
const withDefaults = (saved, player) => ({ ...getDefaultStats(), ...migrateLadder(migrateWordProgress(saved), player) });

/** The storage key of a player's record (no id: the pre-player record). */
export const statsKey = (id) => (id ? PLAYER_PREFIX + id : LEGACY_STATS_KEY);
/** The record's stored text as it is now, null when there is none or storage is blocked. */
export const statsRaw = (id) => { try { return localStorage.getItem(statsKey(id)); } catch { return null; } };

/** Load stats for a player. Defaults to active player if no id given. */
/** The language the app opens in: ?lang= of the link, else the one saved with the player (or before there was one). */
export const firstLang = () => {
  const asked = new URLSearchParams(window.location.search).get('lang');
  return ['he', 'es', 'ar'].includes(asked) ? asked : loadStats()?.uiLanguage || 'en';
};

export const loadStats = (playerId) => {
  const registry = loadPlayerRegistry();
  const id = playerId || registry?.activePlayerId;
  const player = registry?.players?.find((p) => p.id === id);
  if (id) {
    try {
      const saved = localStorage.getItem(PLAYER_PREFIX + id);
      if (saved) return withDefaults(JSON.parse(saved), player);
    } catch (e) {
      console.warn('Failed to load player stats:', e);
    }
    if (storageBlocked && memStats[id]) return withDefaults(memStats[id], player);
  }
  // Fallback: try legacy key (pre-migration or no registry)
  try {
    const saved = localStorage.getItem(LEGACY_STATS_KEY);
    if (saved) return withDefaults(JSON.parse(saved));
  } catch (e) {
    console.warn('Failed to load stats:', e);
  }
  return getDefaultStats();
};

const MAX_QUIZ_HISTORY = 50;

/** Emit a custom event when storage quota is exceeded */
const emitStorageFull = () => {
  try {
    window.dispatchEvent(new CustomEvent('storagefull'));
  } catch { /* ignore */ }
};

/** Persist stats. Defaults to active player if no id given. */
export const saveStats = (stats, playerId) => {
  // Trim quizHistory to prevent localStorage overflow
  if (stats.quizHistory && stats.quizHistory.length > MAX_QUIZ_HISTORY) {
    stats = { ...stats, quizHistory: stats.quizHistory.slice(-MAX_QUIZ_HISTORY) };
  }
  const id = playerId || loadPlayerRegistry()?.activePlayerId;
  if (id) {
    memStats[id] = stats;
    try {
      localStorage.setItem(PLAYER_PREFIX + id, JSON.stringify(stats));
    } catch (e) {
      storageBlocked = true;
      console.warn('Failed to save player stats:', e);
      if (e?.name === 'QuotaExceededError') emitStorageFull();
    }
  } else {
    // No registry yet — save to legacy key
    try {
      localStorage.setItem(LEGACY_STATS_KEY, JSON.stringify(stats));
    } catch (e) {
      console.warn('Failed to save stats:', e);
      if (e?.name === 'QuotaExceededError') emitStorageFull();
    }
  }
};

// --- Word-memory inbox (src/utils/wordMemory.js, public/word-mem.js) ---
// Pages outside the app (arcade games, unit practice, readings) append per-word
// results here; the app folds them into the right player's wordProgress.
export const WORD_INBOX_KEY = 'childrendoenglish-word-inbox';
export const WORD_INBOX_MAX = 400;

/** The inbox entries ({ w, ok, t, s, p?, k? }); malformed rows are dropped. */
export const loadWordInbox = () => {
  try {
    const v = JSON.parse(localStorage.getItem(WORD_INBOX_KEY));
    return Array.isArray(v) ? v.filter((e) => e && typeof e.w === 'string' && e.t > 0) : [];
  } catch { return []; }
};

export const saveWordInbox = (entries) => {
  try {
    if (!entries?.length) localStorage.removeItem(WORD_INBOX_KEY);
    else localStorage.setItem(WORD_INBOX_KEY, JSON.stringify(entries.slice(-WORD_INBOX_MAX)));
  } catch { /* storage unavailable */ }
};

// --- Global preferences (unchanged) ---

export const touchLastActive = (now = Date.now()) => {
  try { localStorage.setItem(LAST_ACTIVE_KEY, String(now)); } catch { /* storage unavailable */ }
};

export const getLastActive = () => {
  try { const v = Number(localStorage.getItem(LAST_ACTIVE_KEY)); return Number.isFinite(v) && v > 0 ? v : 0; } catch { return 0; }
};

/** True when a multi-player registry should skip the "who's playing?" screen. */
export const shouldResumeActivePlayer = (registry, now = Date.now(), lastActive = getLastActive()) => {
  if (!registry?.activePlayerId || !registry.players?.some((p) => p.id === registry.activePlayerId)) return false;
  return lastActive > 0 && now - lastActive >= 0 && now - lastActive < RESUME_WINDOW_MS;
};

export const isDarkMode = () => {
  try {
    const saved = localStorage.getItem(DARK_KEY);
    if (saved !== null) return saved === 'true';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches || false;
  } catch {
    return false;
  }
};

export const saveDarkMode = (dark) => {
  try {
    localStorage.setItem(DARK_KEY, String(dark));
  } catch { /* ignore */ }
};

export const isSoundEnabled = () => {
  try {
    const saved = localStorage.getItem(SOUND_KEY);
    return saved !== 'false'; // default enabled
  } catch {
    return true;
  }
};

export const saveSoundEnabled = (enabled) => {
  try {
    localStorage.setItem(SOUND_KEY, String(enabled));
  } catch { /* ignore */ }
};

// --- Data Export/Import ---

/** Export all player data as a JSON-serializable object */
export const exportAllData = () => {
  const registry = loadPlayerRegistry();
  if (!registry) return null;
  const playerStats = {};
  registry.players.forEach(p => {
    try {
      const raw = localStorage.getItem(PLAYER_PREFIX + p.id);
      if (raw) playerStats[p.id] = JSON.parse(raw);
    } catch { /* ignore */ }
  });
  return { schemaVersion: 2, registry, playerStats, exportedAt: new Date().toISOString() };
};

/** Import data from a previously exported JSON object. Returns { success, error? } */
export const importAllData = (data) => {
  try {
    if (!data || !data.registry || !data.playerStats) {
      return { success: false, error: 'importInvalidFormat' };
    }
    if (!data.registry.players || !Array.isArray(data.registry.players)) {
      return { success: false, error: 'importInvalidRegistry' };
    }
    // Save registry
    savePlayerRegistry(data.registry);
    // Save each player's stats
    for (const [id, stats] of Object.entries(data.playerStats)) {
      localStorage.setItem(PLAYER_PREFIX + id, JSON.stringify(stats));
    }
    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
};

/** Format a Date as YYYY-MM-DD in local timezone */
export const formatLocalDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * Update the user's daily streak. Increments if last active was yesterday,
 * resets to 1 if a day was missed, no-op if already active today.
 * @param {Stats} stats
 * @returns {Stats} Updated stats with currentStreak, longestStreak, lastActiveDate
 */
export const updateStreak = (stats) => {
  const today = formatLocalDate(new Date());
  const yesterday = formatLocalDate(new Date(Date.now() - 86400000));
  const twoDaysAgo = formatLocalDate(new Date(Date.now() - 2 * 86400000));

  if (stats.lastActiveDate === today) return stats;

  // One "streak freeze": a single missed day is forgiven per streak run, so a
  // sick day or a busy weekend doesn't wipe a kid's streak (humane, matches
  // kidsdomath). The freeze re-arms after any normal consecutive day.
  const consecutive = stats.lastActiveDate === yesterday;
  const frozen = !consecutive && stats.lastActiveDate === twoDaysAgo && !stats.streakFreezeUsed;
  const newStreak = consecutive || frozen ? stats.currentStreak + 1 : 1;

  return {
    ...stats,
    streakFreezeUsed: frozen ? true : (consecutive ? false : stats.streakFreezeUsed),
    currentStreak: newStreak,
    longestStreak: Math.max(newStreak, stats.longestStreak),
    lastActiveDate: today,
  };
};

/**
 * Add reviewed words to today's daily goal counter. Resets if the date changed.
 * @param {Stats} stats
 * @param {number} wordsCount - Number of words reviewed in this session
 * @returns {Stats} Updated stats with dailyGoal.wordsReviewed incremented
 */
export const updateDailyGoal = (stats, wordsCount) => {
  const today = formatLocalDate(new Date());
  const daily = stats.dailyGoal;

  if (daily.date === today) {
    return {
      ...stats,
      dailyGoal: { date: today, wordsReviewed: daily.wordsReviewed + wordsCount },
    };
  }

  return {
    ...stats,
    dailyGoal: { date: today, wordsReviewed: wordsCount },
  };
};

/** Does "Delete All" remove this browser key? Every key the site writes except the owner's own "don't count this device" flag.
 *  src/__tests__/storageKeys.test.js lists them all. */
export const deletedByDeleteAll = (k) => !!k && /^(childrendoenglish-|cde[_-])/.test(k) && k !== 'cde_internal';
