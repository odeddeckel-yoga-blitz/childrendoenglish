import { useState, useEffect } from 'react';
import { sendLearn } from '../utils/learnBeacon';
import { BookOpen, Layers, Play, Award, BarChart2, Sun, Moon, Volume2, VolumeX, ListChecks, Download, X, Users, Map, ShieldCheck, Gamepad2, Repeat, Sparkles, ChevronRight } from 'lucide-react';
import SpotlightCards from './SpotlightCards';
import ClassWeekCard from './ClassWeekCard';
import MasteryMap from './MasteryMap';
import { WORDS } from '../data/words';
import { t } from '../utils/i18n';

import LanguagePicker from './LanguagePicker';
import ArcadeIcon from './ArcadeIcon';
import Slots from './Slots';

export default function Menu({ stats, darkMode, soundEnabled, lang = 'en', activePlayer, playerCount: _playerCount = 0, showInstallBanner, isIOS, dueCount: _dueCount = 0, todayCount = 0, onInstall, onDismissInstall, onNavigate, onQuickStart: _onQuickStart, onToggleDark, onToggleSound, onOpenProfilePicker, onSelectLanguage, onContinueCycle, cycleInfo, onOpenSpotlightWord, onPickTopic, homeNext = null }) {
  // homeNext (a RETURNING player, utils/homeNext.js; owner D4 11-26, no split): one smart Next card instead of
  // the Continue hero, "N words learned", a 6-item More. null = a first visit: the home below, unchanged.
  const hn = homeNext;

  const wordsLearned = Object.keys(stats.wordProgress || {}).length;
  const isNewUser = stats.totalQuizzes === 0 && wordsLearned === 0;
  // "More" stays open for the rest of the visit once opened (per tab, a convenience).
  const [moreOpen] = useState(() => { try { return sessionStorage.getItem('cde-menu-more') === '1'; } catch { return false; } });

  // onb m1_*: where a brand-new player's FIRST menu tap goes (continue | spotlight |
  // games | letters | more | grownups | profile | lang | class), against m1_view; views with
  // no tap = left from the menu. Once per tab, new players only (Factory UX read).
  useEffect(() => {
    if (!isNewUser) return;
    try { if (sessionStorage.getItem('cde-m1')) return; sessionStorage.setItem('cde-m1', 'view'); } catch { return; }
    sendLearn('onb', 'm1_view');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const firstTap = (e) => {
    const target = e.target.closest?.('[data-m1]')?.getAttribute('data-m1');
    if (!isNewUser || !target) return;
    try { if (sessionStorage.getItem('cde-m1') !== 'view') return; sessionStorage.setItem('cde-m1', 'tap'); } catch { return; }
    sendLearn('onb', `m1_${target}`);
  };

  return (
    <div className="animate-fade-in space-y-6" onClickCapture={firstTap}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-800 dark:text-slate-100">
            {t('appName', lang)}
          </h1>
          <p className="text-slate-500 text-sm">{t('tagline', lang)}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onToggleSound}
            className="p-2.5 rounded-xl bg-white/50 hover:bg-white/80 transition-colors"
            aria-label={soundEnabled ? t('muteSound', lang) : t('enableSound', lang)}
          >
            {soundEnabled
              ? <Volume2 className="w-5 h-5 text-slate-600 dark:text-slate-300" />
              : <VolumeX className="w-5 h-5 text-slate-400" />
            }
          </button>
          <button
            onClick={onToggleDark}
            className="p-2.5 rounded-xl bg-white/50 hover:bg-white/80 transition-colors"
            aria-label={darkMode ? t('lightMode', lang) : t('darkModeLabel', lang)}
          >
            {darkMode
              ? <Sun className="w-5 h-5 text-amber-500" />
              : <Moon className="w-5 h-5 text-slate-600 dark:text-slate-300" />
            }
          </button>
          {onSelectLanguage && (
            <span className="contents" data-m1="lang"><LanguagePicker lang={lang} onSelectLanguage={onSelectLanguage} /></span>
          )}
        </div>
      </div>

      {/* Active player — tap to open profile picker */}
      {activePlayer && (
        <button
          onClick={onOpenProfilePicker}
          data-m1="profile"
          className="w-full glass rounded-2xl p-3 flex items-center gap-3
                     hover:shadow-md active:scale-[0.98] transition-all text-start"
        >
          <span className="text-2xl">{activePlayer.avatar}</span>
          <span className="flex-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
            {hn ? <Slots text={t('playingAs', lang)} vals={{ name: activePlayer.name }} /> : t('playingAs', lang, { name: activePlayer.name })}
            {hn && (
              <span className="block text-xs font-medium text-emerald-700 dark:text-emerald-300" data-testid="words-learned">
                {hn.learned > 1 ? <Slots text={t('hnLearned', lang)} vals={{ count: hn.learned }} />
                  : hn.learned === 1 ? t('hnLearnedOne', lang) : t('hnLearnedZero', lang)}
              </span>
            )}
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-600 text-xs font-semibold
                           flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
          </span>
        </button>
      )}


      {/* Assessment removed — levels unlock via quiz scores */}

      {/* Learning cycle hero — THE answer to "what do I do?": one continue
          button over the batch ladder (learn 10 → practice through stages →
          advance). Everything below is explore, not the main path. */}
      {hn && <NextCard hn={hn} lang={lang} />}
      {hn && (
        <div className="grid grid-cols-2 gap-3">
          <a href="/games/" data-m1="games" className="glass rounded-2xl p-3 flex items-center gap-3 hover:shadow-lg active:scale-[0.98] transition-all">
            <span className="w-10 h-10 rounded-xl bg-linear-to-br from-emerald-500 to-emerald-600 flex items-center justify-center text-white shrink-0" aria-hidden="true"><Gamepad2 className="w-5 h-5" /></span>
            <span className="font-bold text-sm text-slate-800 dark:text-slate-100">{t('arcadeGames', lang)}</span>
          </a>
          <button onClick={() => onNavigate('letterPath')} data-m1="letters" className="glass rounded-2xl p-3 flex items-center gap-3 hover:shadow-lg active:scale-[0.98] transition-all text-start">
            <span className="w-10 h-10 rounded-xl bg-linear-to-br from-purple-500 to-purple-600 flex items-center justify-center font-black text-white shrink-0" aria-hidden="true" dir="ltr">A<span className="text-purple-200">b</span></span>
            <span className="font-bold text-sm text-slate-800 dark:text-slate-100">{t('letterPath', lang)}</span>
          </button>
        </div>
      )}
      {/* The path stays one tap away when the Next card suggests something else */}
      {hn && hn.next?.kind !== 'path' && hn.path && (
        <button onClick={hn.onOpenPath} data-testid="path-line"
          className="w-full glass rounded-2xl px-4 py-3 flex items-center gap-3 text-start hover:shadow-md active:scale-[0.98] transition-all">
          <Map className="w-5 h-5 text-indigo-600 shrink-0" aria-hidden="true" />
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-bold text-slate-700 dark:text-slate-200">{t('hnPathLine', lang)}</span>
            <span className="block text-xs text-slate-500"><Slots text={t('cycleStageOf', lang)} vals={{ step: hn.path.step, total: hn.path.total }} /></span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400 rtl:rotate-180" aria-hidden="true" />
        </button>
      )}
      {!hn && onContinueCycle && (
        <button
          onClick={onContinueCycle}
          data-m1="continue"
          className="w-full rounded-2xl p-5 text-start text-white shadow-lg
                     bg-linear-to-br from-blue-600 to-indigo-600
                     hover:shadow-xl active:scale-[0.98] transition-all ring-2 ring-emerald-400 ring-offset-2"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-100">
            {cycleInfo?.isNew ? t('startHere', lang) : t('cycleContinue', lang)}
          </p>
          <p className="text-lg font-black mt-1">
            {cycleInfo?.starter ? t('ladderSetStarter', lang) : t(cycleInfo?.label ? 'cycleBatchTitle' : 'cycleBatchTitleNum', lang, { num: (cycleInfo?.batch ?? 0) + 1, label: cycleInfo?.label || '' })}
          </p>
          <div className="flex items-center justify-between mt-2 text-sm text-blue-100">
            <span>{t('cycleStageOf', lang, { step: (cycleInfo?.stage ?? 0) + 1, total: cycleInfo?.stages ?? 3 })}</span>
            <span>{t('cycleMastered', lang, { count: cycleInfo?.mastered ?? 0 })}</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-white/25 overflow-hidden" aria-hidden="true">
            <div className="h-full bg-emerald-300 rounded-full transition-all"
                 style={{ width: `${Math.min(100, Math.round(100 * ((cycleInfo?.batch ?? 0) / (cycleInfo?.totalBatches || 48))))}%` }} />
          </div>
        </button>
      )}

      {/* Today's picks — build-time spotlight of one cold word + one cold game
          (scripts/pick-spotlight.mjs). Sits right under the Continue hero for
          visibility (owner, 2026-10-10); uses the traffic we have, creates none. */}
      <div className="contents" data-m1="spotlight"><SpotlightCards lang={lang} onOpenWord={onOpenSpotlightWord} /></div>

      {/* Main actions */}
      <nav aria-label={t('mainMenuLabel', lang)} className="space-y-3">
        {/* This week in class — the unit a parent pinned on its unit page (RC12) */}
        <div className="contents" data-m1="class"><ClassWeekCard lang={lang} /></div>

        {/* Vocabulary arcade — standalone game pages (full navigation out of the
            SPA; the games' home pill links back). Engagement fix 2026-10-01:
            the games had ZERO in-app doors, so real users never found them. */}
        {!hn && <a
          href="/games/"
          data-m1="games"
          className="w-full glass rounded-2xl p-4 flex items-center gap-4
                     hover:shadow-lg active:scale-[0.98] transition-all text-start"
        >
          <div className="shrink-0">
            <div className="w-12 h-12 rounded-xl bg-linear-to-br from-emerald-500 to-emerald-600
                            flex items-center justify-center text-white" aria-hidden="true"><Gamepad2 className="w-6 h-6" /></div>
          </div>
          <div>
            <p className="font-bold text-slate-800 dark:text-slate-100">{t('arcadeGames', lang)}</p>
            <p className="text-slate-500 text-sm">{t('arcadeGamesDesc', lang)}</p>
          </div>
        </a>}

        {/* Letter-by-letter path — the natural progression for young learners. Back on the short
            menu (11-02 read: taps 9 → 1-2/day once it sat inside More). */}
        {!hn && <button
          onClick={() => onNavigate('letterPath')}
          data-m1="letters"
          className="w-full glass rounded-2xl p-4 flex items-center gap-4
                     hover:shadow-lg active:scale-[0.98] transition-all text-start"
        >
          <div className="shrink-0">
            <div className="w-12 h-12 rounded-xl bg-linear-to-br from-purple-500 to-purple-600
                            flex items-center justify-center font-black text-white text-lg" aria-hidden="true">
              A<span className="text-purple-200">b</span>
            </div>
          </div>
          <div className="flex-1">
            <p className="font-bold text-slate-800 dark:text-slate-100">{t('letterPath', lang)}</p>
            <p className="text-slate-500 text-sm">{t('letterPathDesc', lang)}</p>
          </div>
        </button>}

        {/* Mastery map (kit RL16): only once the child has answered a word; a topic tap starts a quiz */}
        {onPickTopic && <MasteryMap wordMap={stats.wordMap} wordProgress={stats.wordProgress} words={WORDS} lang={lang} onPickTopic={onPickTopic} />}

        {/* Everything else, behind one disclosure (persona P1/P2: a short kid menu =
            Continue · Game of the day · Games · More). Today leads when it has words. */}
        <details className="glass rounded-2xl group" data-testid="menu-more" data-m1="more" open={moreOpen}
          onToggle={(e) => { try { sessionStorage.setItem('cde-menu-more', e.currentTarget.open ? '1' : '0'); } catch { /* storage off */ } }}>
          <summary className="cursor-pointer list-none p-4 flex items-center justify-between font-bold text-slate-700 dark:text-slate-200">
            <span className="inline-flex items-center gap-1">{t('menuMore', lang)}{!isNewUser && todayCount > 0 && <> · <Sun className="w-4 h-4 text-amber-500" aria-hidden="true" /></>}</span>
            <span aria-hidden="true" className="transition-transform group-open:rotate-180">▾</span>
          </summary>
          <div className="space-y-3 p-3 pt-0">
            {/* Today — the day's ~5-minute run (due + missed + a few new words), always on top */}
            {!isNewUser && todayCount > 0 && (
              <button
                onClick={() => onNavigate('today')}
                data-testid="today-card"
                className="w-full glass rounded-2xl p-4 flex items-center gap-4 transition-all text-start
                           hover:shadow-lg active:scale-[0.98] border border-amber-200 bg-amber-50/60"
              >
                <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-linear-to-br from-amber-400 to-orange-500">
                  <Sun className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-slate-800 dark:text-slate-100">{t('today', lang)}</p>
                  <p className="text-slate-500 text-sm">{t('todayDesc', lang, { count: todayCount })}</p>
                </div>
              </button>
            )}

            {!isNewUser && !hn && (
              <>
            <button
              onClick={() => onNavigate('personalList')}
              className="w-full glass rounded-2xl p-4 flex items-center gap-4
                         hover:shadow-lg active:scale-[0.98] transition-all text-start"
            >
              <div className="w-12 h-12 rounded-xl bg-linear-to-br from-purple-500 to-purple-600
                              flex items-center justify-center shrink-0">
                <ListChecks className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="font-bold text-slate-800 dark:text-slate-100">{t('myWordList', lang)}</p>
                <p className="text-slate-500 text-sm">{t('myWordListDesc', lang)}</p>
              </div>
            </button>

            <button
              onClick={() => onNavigate('learningPath')}
              className="w-full glass rounded-2xl p-4 flex items-center gap-4
                         hover:shadow-lg active:scale-[0.98] transition-all text-start"
            >
              <div className="w-12 h-12 rounded-xl bg-linear-to-br from-indigo-500 to-indigo-600
                              flex items-center justify-center shrink-0">
                <Map className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="font-bold text-slate-800 dark:text-slate-100">{t('learningPath', lang)}</p>
                <p className="text-slate-500 text-sm">{t('learningPathDesc', lang)}</p>
              </div>
            </button>
              </>
            )}

        {/* Play Quiz — primary action for new users */}
        <button
          onClick={() => onNavigate('levelSelect')}
          className="w-full glass rounded-2xl p-4 flex items-center gap-4
                     hover:shadow-lg active:scale-[0.98] transition-all text-start"
        >
          <div className="relative shrink-0">
            <div className="w-12 h-12 rounded-xl bg-linear-to-br from-blue-500 to-blue-600
                            flex items-center justify-center">
              <Play className="w-6 h-6 text-white" />
            </div>
          </div>
          <div className="flex-1">
            <p className="font-bold text-slate-800 dark:text-slate-100">{t('playQuiz', lang)}</p>
            <p className="text-slate-500 text-sm">{t('playQuizDesc', lang)}</p>
          </div>
        </button>
        {/* Learn Words */}
        <button
          onClick={() => onNavigate('learning')}
          className="w-full glass rounded-2xl p-4 flex items-center gap-4
                     hover:shadow-lg active:scale-[0.98] transition-all text-start"
        >
          <div className="relative shrink-0">
            <div className="w-12 h-12 rounded-xl bg-linear-to-br from-emerald-500 to-emerald-600
                            flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
          </div>
          <div className="flex-1">
            <p className="font-bold text-slate-800 dark:text-slate-100">{t('learnWords', lang)}</p>
            <p className="text-slate-500 text-sm">{t('learnWordsDesc', lang)}</p>
          </div>
        </button>
        <button
          onClick={() => onNavigate('flashcards')}
          className="w-full glass rounded-2xl p-4 flex items-center gap-4
                     hover:shadow-lg active:scale-[0.98] transition-all text-start"
        >
          <div className="shrink-0">
            <div className="w-12 h-12 rounded-xl bg-linear-to-br from-amber-500 to-amber-600
                            flex items-center justify-center">
              <Layers className="w-6 h-6 text-white" />
            </div>
          </div>
          <div>
            <p className="font-bold text-slate-800 dark:text-slate-100">{t('flashcards', lang)}</p>
            <p className="text-slate-500 text-sm">{t('flashcardsDesc', lang)}</p>
          </div>
        </button>
            {!isNewUser && (
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => onNavigate('progress')}
            className="glass rounded-2xl p-4 flex items-center gap-3
                       hover:shadow-lg active:scale-[0.98] transition-all"
          >
            <BarChart2 className="w-5 h-5 text-blue-600" />
            <div className="text-start">
              <p className="font-semibold text-sm text-slate-800 dark:text-slate-100">{t('progress', lang)}</p>
              <p className="text-xs text-slate-500">{wordsLearned} {t('words', lang)}</p>
            </div>
          </button>

          <button
            onClick={() => onNavigate('badges')}
            className="glass rounded-2xl p-4 flex items-center gap-3
                       hover:shadow-lg active:scale-[0.98] transition-all"
          >
            <Award className="w-5 h-5 text-amber-600" />
            <div className="text-start">
              <p className="font-semibold text-sm text-slate-800 dark:text-slate-100">{t('badges', lang)}</p>
              <p className="text-xs text-slate-500">{stats.badges?.length || 0} {t('earned', lang)}</p>
            </div>
          </button>
        </div>
            )}
          </div>
        </details>

        {isNewUser && (
          <p className="text-center text-sm text-slate-400">{t('menuMoreFeatures', lang)}</p>
        )}

      </nav>


      {/* PWA install banner */}
      {showInstallBanner && (
        <div className="glass rounded-2xl p-4 flex items-center gap-3 border border-blue-200 bg-blue-50/50">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
            <Download className="w-5 h-5 text-blue-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{t('installApp', lang)}</p>
            <p className="text-xs text-slate-500">{isIOS ? t('installIOS', lang) : t('installDesc', lang)}</p>
          </div>
          {!isIOS && (
            <button onClick={onInstall} className="px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 active:scale-95 transition-all">
              {t('install', lang)}
            </button>
          )}
          <button onClick={onDismissInstall} className="p-1 rounded-lg hover:bg-slate-200 transition-colors" aria-label={t('dismissInstall', lang)}>
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      )}

      {/* For grown-ups — the parent area (always reachable, also before the first
          quiz) and the legal links, folded so the kid screen stays adult-free (P4). */}
      <details className="text-center" data-kdm-audience="teacher" data-m1="grownups">
        <summary className="cursor-pointer list-none text-xs font-semibold text-slate-400 hover:text-slate-600">{t('forGrownUps', lang)} ▾</summary>
        <div className="mt-3 space-y-3 text-start">
        {/* returning home: the long-tail kid items moved here from More (routes unchanged) */}
        {hn && !isNewUser && [
          { to: 'personalList', Icon: ListChecks, color: 'text-purple-600', title: 'myWordList', desc: 'myWordListDesc' },
          { to: 'learningPath', Icon: Map, color: 'text-indigo-600', title: 'learningPath', desc: 'learningPathDesc' },
        ].map(({ to, Icon, color, title, desc }) => (
          <button key={to} onClick={() => onNavigate(to)}
            className="w-full glass rounded-2xl p-3.5 flex items-center gap-3 hover:shadow-md active:scale-[0.98] transition-all text-start">
            <Icon className={`w-5 h-5 ${color} shrink-0`} aria-hidden="true" />
            <span className="flex-1">
              <span className="block text-sm font-semibold text-slate-700 dark:text-slate-200">{t(title, lang)}</span>
              <span className="block text-xs text-slate-500">{t(desc, lang)}</span>
            </span>
          </button>
        ))}
        <button
          onClick={() => onNavigate('parentDashboard')}
          className="w-full glass rounded-2xl p-3.5 flex items-center gap-3
                     hover:shadow-md active:scale-[0.98] transition-all text-start"
        >
          <ShieldCheck className="w-5 h-5 text-teal-600 shrink-0" />
          <span className="flex-1">
            <span className="block text-sm font-semibold text-slate-700 dark:text-slate-200">{t('parentDashboard', lang)}</span>
            <span className="block text-xs text-slate-500">{t('parentDashboardHint', lang)}</span>
          </span>
        </button>
      <div className="text-center space-y-1">
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => onNavigate('privacy')}
            className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
          >
            {t('privacyPolicy', lang)}
          </button>
          <span className="text-slate-300">|</span>
          <button
            onClick={() => onNavigate('terms')}
            className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
          >
            {t('termsOfService', lang)}
          </button>
        </div>
      </div>
        </div>
      </details>
    </div>
  );
}

/** The one smart Next card (returning home). kind: mreq (missed-word re-quiz, with "Not me") | path | game. */
function NextCard({ hn, lang }) {
  const { next } = hn;
  const shell = 'w-full rounded-2xl p-5 text-start text-white shadow-lg bg-linear-to-br hover:shadow-xl active:scale-[0.98] transition-all ring-2 ring-emerald-400 ring-offset-2';
  const label = <p className="text-xs font-semibold uppercase tracking-wide text-white/85">{hn.isNew ? t('startHere', lang) : t('hnNextLabel', lang)}</p>;
  if (next.kind === 'mreq') {
    return (
      <div className={`${shell} from-amber-600 to-orange-700 space-y-3`} data-testid="next-card" data-kind="mreq">
        <button type="button" onClick={hn.onNext} data-m1="continue" className="w-full text-start">
          {label}
          <p className="text-lg font-black mt-1 flex items-center gap-2">
            <Repeat className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span><Slots text={t('hnMreqTitle', lang)} vals={{ name: hn.name }} /></span>
          </p>
          <p className="text-sm text-white/90 mt-1"><Slots text={t('hnMreqDesc', lang)} vals={{ count: next.words.length }} /></p>
        </button>
        <button type="button" onClick={hn.onNotMe} data-testid="not-me"
          className="px-3 py-2 rounded-lg bg-white/20 hover:bg-white/30 text-sm font-bold flex items-center gap-1.5">
          <Users className="w-4 h-4" aria-hidden="true" /> {t('hnNotMe', lang)}
        </button>
      </div>
    );
  }
  if (next.kind === 'game') {
    return (
      <a href={`/games/${next.game}/`} onClick={hn.onNext} data-m1="continue" data-testid="next-card" data-kind="game"
        className={`block ${shell} from-emerald-600 to-teal-700`}>
        {label}
        <p className="text-lg font-black mt-1 flex items-center gap-2">
          <ArcadeIcon id={next.game} className="w-5 h-5 shrink-0" />
          <span><Slots text={t('hnGameTitle', lang)} vals={{ name: hn.gameName }} /></span>
        </p>
        <p className="text-sm text-white/90 mt-1">{t('hnGameDesc', lang)}</p>
      </a>
    );
  }
  const p = hn.path || {};
  return (
    <button type="button" onClick={hn.onNext} data-m1="continue" data-testid="next-card" data-kind="path"
      className={`${shell} from-blue-600 to-indigo-600`}>
      {label}
      <p className="text-lg font-black mt-1 flex items-center gap-2">
        <Sparkles className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>{p.starter ? t('ladderSetStarter', lang) : <Slots text={t(p.label ? 'cycleBatchTitle' : 'cycleBatchTitleNum', lang)} vals={p.label ? { num: p.num ?? 1, label: p.label } : { num: p.num ?? 1 }} />}</span>
      </p>
      <p className="text-sm text-blue-100 mt-1"><Slots text={t('hnPathDesc', lang)} vals={{ step: p.step ?? 1, total: p.total ?? 5, mode: p.mode || '' }} /></p>
      <div className="mt-2 h-2 rounded-full bg-white/25 overflow-hidden" aria-hidden="true">
        <div className="h-full bg-emerald-300 rounded-full transition-all" style={{ width: `${Math.round(100 * Math.min(1, ((p.step ?? 1) - 1) / (p.total || 5)))}%` }} />
      </div>
    </button>
  );
}
