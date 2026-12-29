import { useState, useEffect, useRef } from 'react';
import { sendLearn } from '../utils/learnBeacon';
import { Sun, Moon, Volume2, VolumeX, Users, ChevronDown, ChevronRight } from 'lucide-react';
import SpotlightCards from './SpotlightCards';
import ClassWeekCard from './ClassWeekCard';
import MasteryMap from './MasteryMap';
import { WORDS } from '../data/words';
import { t } from '../utils/i18n';

import AppHeader from './AppHeader';
import Pic from './Pic';
import Ltr from './Ltr';
import Slots from './Slots';
import Avatar from './Avatar';

export default function Menu({ stats, darkMode, soundEnabled, lang = 'en', activePlayer, playerCount: _playerCount = 0, dueCount: _dueCount = 0, todayCount = 0, onNavigate, onQuickStart: _onQuickStart, onToggleDark, onToggleSound, onOpenProfilePicker, onSelectLanguage, onContinueCycle, cycleInfo, onOpenSpotlightWord, onPickTopic, homeNext = null }) {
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
  // B1 diagnostic (12-12): m1_left = the tab hid while the first menu view still had no tap (once per menu view, in
  // memory; the existing cde-m1 tab note decides, and is not changed, so a later tap still counts as m1_<target>).
  const m1Left = useRef(false);
  useEffect(() => {
    if (!isNewUser) return undefined;
    const onHide = () => {
      if (document.visibilityState !== 'hidden' || m1Left.current) return;
      try { if (sessionStorage.getItem('cde-m1') !== 'view') return; } catch { return; }
      m1Left.current = true;
      sendLearn('onb', 'm1_left');
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const firstTap = (e) => {
    const target = e.target.closest?.('[data-m1]')?.getAttribute('data-m1');
    if (!isNewUser || !target) return;
    try { if (sessionStorage.getItem('cde-m1') !== 'view') return; sessionStorage.setItem('cde-m1', 'tap'); } catch { return; }
    sendLearn('onb', `m1_${target}`);
  };

  return (
    <div onClickCapture={firstTap}>
      <AppHeader lang={lang} onSelectLanguage={onSelectLanguage} className="top"
        after={(
          <>
            {/* The logo says the name in English; in another language the name stands here too */}
            <div className="greet">
              <h1 className={t('appName', lang) === 'Children Do English' ? 'sr-only' : undefined}>{t('appName', lang)}</h1>
              <p>{t('tagline', lang)}</p>
            </div>
            {/* Active player: tap to open the profile picker */}
            {activePlayer && (
              <button onClick={onOpenProfilePicker} data-m1="profile" className="t who">
                <Avatar of={activePlayer.avatar} className="" />
                <span>
                  {hn || lang === 'he' ? <Slots text={t('playingAs', lang)} vals={{ name: activePlayer.name }} /> : t('playingAs', lang, { name: activePlayer.name })}
                  {hn && (
                    <small data-testid="words-learned">
                      {hn.learned > 1 ? <Slots text={t('hnLearned', lang)} vals={{ count: hn.learned }} />
                        : hn.learned === 1 ? t('hnLearnedOne', lang) : t('hnLearnedZero', lang)}
                    </small>
                  )}
                </span>
                <Users aria-hidden="true" />
              </button>
            )}
          </>
        )}
      >
        <button onClick={onToggleSound} className="sq" style={{ order: 4 }} aria-label={soundEnabled ? t('muteSound', lang) : t('enableSound', lang)}>
          {soundEnabled ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
        </button>
        <button onClick={onToggleDark} className="sq" style={{ order: 4 }} aria-label={darkMode ? t('lightMode', lang) : t('darkModeLabel', lang)}>
          {darkMode ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
        </button>
      </AppHeader>

      <div className="menu">
        <div>
          {/* THE answer to "what do I do?": one card with one dark button. Everything below is explore, not the main path. */}
          {hn && <NextCard hn={hn} lang={lang} />}
          {!hn && onContinueCycle && (
            <NowCard as="button" onClick={onContinueCycle} lang={lang}
              tag={cycleInfo?.isNew ? t('startHere', lang) : t('cycleContinue', lang)}
              title={<Ltr lang={lang} text={cycleInfo?.setKey ? t(cycleInfo.setKey, lang) : t(cycleInfo?.label ? 'cycleBatchTitle' : 'cycleBatchTitleNum', lang, { num: (cycleInfo?.batch ?? 0) + 1, label: cycleInfo?.label || '' })} />}
              sub={(
                <span style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span><Ltr lang={lang} text={t('cycleStageOf', lang, { step: (cycleInfo?.stage ?? 0) + 1, total: cycleInfo?.stages ?? 3 })} /></span>
                  <span><Ltr lang={lang} text={t('cycleMastered', lang, { count: cycleInfo?.mastered ?? 0 })} /></span>
                </span>
              )}
              bar={Math.min(1, (cycleInfo?.batch ?? 0) / (cycleInfo?.totalBatches || 48))}
              go={t(cycleInfo?.isNew ? 'landingStart' : 'continue', lang)} />
          )}
          {hn && (
            <div className="two">
              <a href="/games/" data-m1="games" className="t"><Pic of="robot" /><span><b>{t('arcadeGames', lang)}</b></span></a>
              <button onClick={() => onNavigate('letterPath')} data-m1="letters" className="t"><Pic of="abc" /><span><b>{t('letterPath', lang)}</b></span></button>
            </div>
          )}
          {/* The path stays one tap away when the Next card suggests something else */}
          {hn && hn.next?.kind !== 'path' && hn.path && (
            <button onClick={hn.onOpenPath} data-testid="path-line" className="t">
              <Pic of="boat" />
              <span><b>{t('hnPathLine', lang)}</b><small><Slots text={t('cycleStageOf', lang)} vals={{ step: hn.path.step, total: hn.path.total }} /></small></span>
              <ChevronRight className="rtl:rotate-180" aria-hidden="true" />
            </button>
          )}

          {/* Today's picks — build-time spotlight of one cold word + one cold game
              (scripts/pick-spotlight.mjs). Sits right under the Continue hero for
              visibility (owner, 2026-10-10); uses the traffic we have, creates none. */}
          <div className="contents" data-m1="spotlight"><SpotlightCards lang={lang} onOpenWord={onOpenSpotlightWord} /></div>
        </div>

        <div>
          <nav aria-label={t('mainMenuLabel', lang)} className="stack">
            {/* This week in class — the unit a parent pinned on its unit page (RC12) */}
            <div className="contents" data-m1="class"><ClassWeekCard lang={lang} /></div>

            {/* Vocabulary arcade: standalone game pages (full navigation out of the SPA; the games' home pill links back). */}
            {!hn && <a href="/games/" data-m1="games" className="t"><Pic of="robot" /><span><b>{t('arcadeGames', lang)}</b><small>{t('arcadeGamesDesc', lang)}</small></span></a>}

            {/* Letter-by-letter path — the natural progression for young learners. Back on the short
                menu (11-02 read: taps 9 → 1-2/day once it sat inside More). */}
            {!hn && <Item art="abc" title="letterPath" desc="letterPathDesc" lang={lang} onClick={() => onNavigate('letterPath')} data-m1="letters" />}

            {/* Mastery map (kit RL16): only once the child has answered a word; a topic tap starts a quiz */}
            {onPickTopic && <MasteryMap wordMap={stats.wordMap} wordProgress={stats.wordProgress} words={WORDS} lang={lang} onPickTopic={onPickTopic} />}

            {/* Everything else, behind one disclosure (persona P1/P2: a short kid menu =
                Continue · Game of the day · Games · More). Today leads when it has words. */}
            <details className="fold group" data-testid="menu-more" data-m1="more" open={moreOpen}
              onToggle={(e) => { try { sessionStorage.setItem('cde-menu-more', e.currentTarget.open ? '1' : '0'); } catch { /* storage off */ } }}>
              <summary>
                <b>{t('menuMore', lang)}</b>
                <ChevronDown className="w-5 h-5 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="stack">
                {/* Today: the day's ~5-minute run (due + missed + a few new words), always on top */}
                {!isNewUser && todayCount > 0 && (
                  <Item art="star" title="today" text={t('todayDesc', lang, { count: todayCount })} lang={lang} onClick={() => onNavigate('today')} data-testid="today-card" />
                )}
                {!isNewUser && !hn && (
                  <>
                    <Item art="pencil" title="myWordList" desc="myWordListDesc" lang={lang} onClick={() => onNavigate('personalList')} />
                    <Item art="boat" title="learningPath" desc="learningPathDesc" lang={lang} onClick={() => onNavigate('learningPath')} />
                  </>
                )}
                <Item art="ear" title="playQuiz" desc="playQuizDesc" lang={lang} onClick={() => onNavigate('levelSelect')} />
                <Item art="book" title="learnWords" desc="learnWordsDesc" lang={lang} onClick={() => onNavigate('learning')} />
                <Item art="page" title="flashcards" desc="flashcardsDesc" lang={lang} onClick={() => onNavigate('flashcards')} />
                {!isNewUser && (
                  <div className="two">
                    <Item art="tree" title="progress" text={`${wordsLearned} ${t('words', lang)}`} lang={lang} onClick={() => onNavigate('progress')} />
                    <Item art="rainbow" title="badges" text={`${stats.badges?.length || 0} ${t('earned', lang)}`} lang={lang} onClick={() => onNavigate('badges')} />
                  </div>
                )}
              </div>
            </details>

            {isNewUser && <p className="hint" style={{ textAlign: 'center' }}>{t('menuMoreFeatures', lang)}</p>}
          </nav>

          {/* For grown-ups: the parent area (always reachable, also before the first
              quiz) and the legal links, folded so the kid screen stays adult-free (P4). */}
          <details className="fold group" data-kdm-audience="teacher" data-m1="grownups">
            <summary>
              <span>{t('forGrownUps', lang)}</span>
              <ChevronDown className="w-5 h-5 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="stack">
              {/* returning home: the long-tail kid items moved here from More (routes unchanged) */}
              {hn && !isNewUser && (
                <>
                  <Item art="pencil" title="myWordList" desc="myWordListDesc" lang={lang} onClick={() => onNavigate('personalList')} />
                  <Item art="boat" title="learningPath" desc="learningPathDesc" lang={lang} onClick={() => onNavigate('learningPath')} />
                </>
              )}
              <Item art="team" title="parentDashboard" desc="parentDashboardHint" lang={lang} onClick={() => onNavigate('parentDashboard')} />
              <div className="links">
                <button onClick={() => onNavigate('privacy')}>{t('privacyPolicy', lang)}</button>
                <button onClick={() => onNavigate('terms')}>{t('termsOfService', lang)}</button>
              </div>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}

/** One line of the menu: a drawing, the name, what it is. */
function Item({ art, title, desc, text, lang, ...rest }) {
  return (
    <button type="button" className="t" {...rest}>
      <Pic of={art} />
      <span><b>{t(title, lang)}</b><small><Ltr lang={lang} text={text ?? t(desc, lang)} /></small></span>
    </button>
  );
}

/** The one thing to do now: a panel in one colour with one dark button. The whole panel takes the tap, as before. */
function NowCard({ as: As, color = '#ffe9a3', tag, title, sub, bar, go, ...rest }) {
  return (
    <As data-m1="continue" className="now" style={{ '--c': color }} {...rest}>
      <NowText tag={tag} title={title} sub={sub} bar={bar} go={go} />
    </As>
  );
}
function NowText({ tag, title, sub, bar, go }) {
  return (
    <>
      <span className="tag">{tag}</span>
      <span className="big">{title}</span>
      <span className="sub">{sub}</span>
      {bar !== undefined && <span className="bar" aria-hidden="true"><i style={{ width: `${Math.round(100 * bar)}%` }} /></span>}
      <span className="btn">{go}</span>
    </>
  );
}

/** The one smart Next card (returning home). kind: mreq (missed-word re-quiz, with "Not me") | path | game. */
function NextCard({ hn, lang }) {
  const { next } = hn;
  const tag = hn.isNew ? t('startHere', lang) : t('hnNextLabel', lang);
  if (next.kind === 'mreq') {
    return (
      <div className="now" style={{ '--c': '#ffcf9e' }} data-testid="next-card" data-kind="mreq">
        <button type="button" onClick={hn.onNext} data-m1="continue" className="go">
          <NowText tag={tag} title={<Slots text={t('hnMreqTitle', lang)} vals={{ name: hn.name }} />}
            sub={<Slots text={t('hnMreqDesc', lang)} vals={{ count: next.words.length }} />} go={t('landingStart', lang)} />
        </button>
        <button type="button" onClick={hn.onNotMe} data-testid="not-me" className="alt">
          <Users className="w-4 h-4" aria-hidden="true" /> {t('hnNotMe', lang)}
        </button>
      </div>
    );
  }
  if (next.kind === 'game') {
    return (
      <NowCard as="a" href={`/games/${next.game}/`} onClick={hn.onNext} data-testid="next-card" data-kind="game" color="#c9efb8" tag={tag}
        title={<Slots text={t('hnGameTitle', lang)} vals={{ name: hn.gameName }} />} sub={t('hnGameDesc', lang)} go={<><Pic of="robot" className="ic" />{t('spotlightPlay', lang)}</>} />
    );
  }
  const p = hn.path || {};
  return (
    <NowCard as="button" type="button" onClick={hn.onNext} data-testid="next-card" data-kind="path" tag={tag}
      title={p.setKey ? <Ltr lang={lang} text={t(p.setKey, lang)} /> : <Slots text={t(p.label ? 'cycleBatchTitle' : 'cycleBatchTitleNum', lang)} vals={p.label ? { num: p.num ?? 1, label: p.label } : { num: p.num ?? 1 }} />}
      sub={<Slots text={t('hnPathDesc', lang)} vals={{ step: p.step ?? 1, total: p.total ?? 5, mode: p.modeKey ? t(p.modeKey, lang) : '' }} />}
      bar={Math.min(1, ((p.step ?? 1) - 1) / (p.total || 5))} go={t(hn.isNew ? 'landingStart' : 'continue', lang)} />
  );
}
