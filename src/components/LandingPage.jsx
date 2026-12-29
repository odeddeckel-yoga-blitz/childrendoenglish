import { WORD_COUNT } from '../data/wordCount';
import { STEP_COUNT } from '../data/stepCount';
import { useState, useEffect, useRef } from 'react';
import { Play, ChevronDown, X, Check } from 'lucide-react';
import SpotlightCards from './SpotlightCards';
import ClassWeekCard from './ClassWeekCard';
import AppHeader from './AppHeader';
import Pic from './Pic';
import Ltr from './Ltr';
import { t, LANGS } from '../utils/i18n';

// Every section with the drawing of the home page that fits it (scripts/hub/art.mjs)
const FEATURES = [['Learn', 'book'], ['Flashcards', 'page'], ['Quiz', 'ear'], ['Progress', 'star']];
const TRUST = [['trustNoAds', 'key'], ['trustOffline', 'house'], ['trustProfiles', 'team'], ['trustHebrew', 'talk']];

function FAQItem({ index, lang }) {
  const [open, setOpen] = useState(false);
  const contentRef = useRef(null);

  return (
    <div className="fold q">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        id={`faq-btn-${index}`}
        aria-controls={`faq-content-${index}`}
      >
        <span>{t(`faq${index + 1}Q`, lang)}</span>
        <ChevronDown className={`w-5 h-5 transition-transform duration-300 shrink-0 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <div
        ref={contentRef}
        className="transition-[max-height] duration-300 ease-in-out overflow-hidden"
        aria-hidden={!open}
        id={`faq-content-${index}`}
        role="region"
        aria-labelledby={`faq-btn-${index}`}
        style={{ maxHeight: open ? `${contentRef.current?.scrollHeight ?? 200}px` : '0px', padding: 0 }}
      >
        <p className="hint" style={{ padding: '0 16px 14px' }}>
          <Ltr text={t(`faq${index + 1}A`, lang, { n: WORD_COUNT, steps: STEP_COUNT })} lang={lang} />
        </p>
      </div>
    </div>
  );
}

// Each tile advertises itself in ITS OWN language: a Spanish-speaking parent
// scanning the grid finds "Español" without reading anything else.
const TILE_DESC = {
  en: 'Learn vocabulary in English',
  he: 'ממשק מלא בעברית',
  es: 'Interfaz en español',
  ar: 'واجهة بالعربية',
};

/** The start page in the look of the home page (src/start.css). What stands above the language tiles is also in index.html, as the
 *  picture that is there before the app has loaded: startLook.test.jsx compares the two, so nothing moves when the app takes over. */
export default function LandingPage({ lang = 'en', onLanguageStart, onPrivacy, onTerms, onSelectLanguage, onOpenSpotlightWord }) {
  // Browser-language suggestion: one-time, non-blocking, dismiss remembered.
  // navigator.language only (no geo-IP) — COPPA-simple.
  const [suggest, setSuggest] = useState(null);
  useEffect(() => {
    try {
      // ?lang= already chose the language: never ask again.
      if (lang !== 'en' || new URLSearchParams(window.location.search).get('lang') || localStorage.getItem('cde-lang-suggest-done')) return;
      const nav = (navigator.language || '').slice(0, 2);
      const match = LANGS.find((l) => l.ready !== false && l.code !== 'en' && l.code === nav);
      if (match) setSuggest(match);
    } catch { /* storage unavailable */ }
  }, [lang]);
  const dismissSuggest = () => {
    setSuggest(null);
    try { localStorage.setItem('cde-lang-suggest-done', '1'); } catch { /* ignore */ }
  };

  // Only what is true today: the Spanish text still names the old number of steps, so there the line waits until the text is changed
  const facts = [['landingStatsWords', WORD_COUNT], ['landingStatsCategories', 13], ['landingStatsModes', STEP_COUNT]]
    .map(([key, n]) => [t(key, lang, { n: WORD_COUNT, steps: STEP_COUNT }), n]).filter(([text, n]) => text.includes(String(n))).map(([text]) => text);
  const card = ([key, art], title, desc) => (
    <div key={key} className="t"><Pic of={art} /><span><h3 className="f" style={{ fontSize: 18, lineHeight: 1.15 }}><Ltr text={title} lang={lang} /></h3><small><Ltr text={desc} lang={lang} /></small></span></div>
  );

  return (
    <div>
      <AppHeader lang={lang} onSelectLanguage={onSelectLanguage} />

      {/* Browser-language suggestion (es: "¿Prefieres español?"). Fixed at the foot of the screen: it comes after the first paint,
          and between the header and the title it pushed the whole page down. */}
      {suggest && (
        <div dir={suggest.rtl ? 'rtl' : 'ltr'} className="t ask">
          <span>{suggest.code === 'es' ? '¿Prefieres español?' : suggest.code === 'ar' ? 'هل تفضل العربية؟' : suggest.native + '?'}</span>
          <button onClick={() => { dismissSuggest(); onSelectLanguage(suggest.code); }} className="btn">
            {suggest.code === 'es' ? 'Sí' : suggest.code === 'ar' ? 'نعم' : suggest.code === 'he' ? 'כן' : 'Yes'}
          </button>
          <button onClick={dismissSuggest} className="sq" aria-label={t('dismissLabel', lang)}><X aria-hidden="true" /></button>
        </div>
      )}

      <section>
        <h1><Ltr text={t('landingHeroTitle', lang)} lang={lang} /></h1>
        <p className="lead"><Ltr text={t('landingHeroDesc', lang)} lang={lang} /></p>

        {/* One start (UX audit CUX7): the page's language is the default; the tiles below stay as the language switch */}
        <div className="now hero" style={{ '--c': '#ffe9a3' }}>
          <div>
            <p className="facts">{facts.map((text) => <span key={text}><Ltr text={text} lang={lang} /></span>)}</p>
            <button onClick={() => onLanguageStart(lang)} data-kdm-primary data-testid="landing-start" className="btn">
              <Play aria-hidden="true" /> {t('landingStart', lang)}
            </button>
          </div>
          <div className="stk" aria-hidden="true">{['cat', 'apple', 'boat'].map((k) => <Pic key={k} of={k} className="" />)}</div>
        </div>

        {/* Language selection: one tap starts the app in that language. Tiles render from the LANGS registry (ready ones only),
            each in its own language, so adding language #5 is a data change. */}
        <p className="or">{t('landingOrPickLang', lang)}</p>
        <div className="langs">
          {LANGS.filter((l) => l.ready !== false).map((l) => (
            <button key={l.code} onClick={() => onLanguageStart(l.code)} dir={l.rtl ? 'rtl' : 'ltr'} lang={l.code}>
              <b>{l.native}</b><small>{TILE_DESC[l.code] || ''}</small>
            </button>
          ))}
        </div>

        {/* Teacher door (UX audit CUX8, persona P3): one line, under the start tiles */}
        <nav aria-label={t('forTeachers', lang)} className="links" style={{ marginTop: 12 }}>
          <b>{t('forTeachers', lang)}:</b>
          {[['/band-1/', 'teacherBand1'], ['/units/', 'teacherUnits'], ['/battle/', 'teacherBattle'], [lang === 'he' ? '/printable-flashcards/hebrew/' : '/printable-flashcards/', 'teacherPrint']]
            .map(([href, key]) => <a key={href} href={href}><span><Ltr text={t(key, lang)} lang={lang} /></span></a>)}
        </nav>
      </section>

      {/* Today's picks — same build-time spotlight as the home menu, so first
          visits (SEO/AI arrivals) also get a door to the cold tail. */}
      <section style={{ maxWidth: 640, marginTop: 24 }}>
        <ClassWeekCard lang={lang} className="mb-4" />
        <SpotlightCards lang={lang} onOpenWord={onOpenSpotlightWord} />
      </section>

      <section>
        <h2>{t('landingFeaturesHeading', lang)}</h2>
        <div className="cols stack">{FEATURES.map((f) => card(f, t(`feature${f[0]}Title`, lang), t(`feature${f[0]}Desc`, lang, { n: WORD_COUNT })))}</div>
      </section>

      <section>
        <h2>{t('howItWorksTitle', lang)}</h2>
        <div className="cols stack">
          {[1, 2, 3].map((i) => (
            <div key={i} className="t">
              <span className="p num f" aria-hidden="true">{i}</span>
              <span><h3 className="f" style={{ fontSize: 18, lineHeight: 1.15 }}>{t(`howStep${i}Title`, lang)}</h3><small>{t(`howStep${i}Desc`, lang)}</small></span>
            </div>
          ))}
        </div>
      </section>

      {/* App preview: a question as it looks */}
      <section>
        <h2>{t('appPreviewTitle', lang)}</h2>
        <div className="demo">
          <p className="hint"><Ltr text={t('appPreviewQuestion', lang)} lang={lang} /></p>
          <p className="f">{t('appPreviewPrompt', lang)}</p>
          <img src="/images/cat.webp" alt="" width="512" height="512" loading="lazy" />
          <div className="two">
            {['Dog', 'Cat', 'Fish', 'Bird'].map((w) => (
              <span key={w} className={w === 'Cat' ? 'yes-it-is' : ''}>{t(`appPreview${w}`, lang)}{w === 'Cat' && <Check aria-hidden="true" />}</span>
            ))}
          </div>
        </div>
      </section>

      <section>
        <h2>{t('trustTitle', lang)}</h2>
        <div className="cols stack">{TRUST.map((f) => card(f, t(f[0], lang), t(`${f[0]}Desc`, lang)))}</div>
      </section>

      {/* Methodology */}
      <section style={{ marginTop: 24 }}>
        <div className="t"><Pic of="sort" /><span><h2 style={{ fontSize: 18, margin: 0 }}>{t('methodologyTitle', lang)}</h2><small>{t('methodologyDesc', lang)}</small></span></div>
      </section>

      <section>
        <h2>{t('faqTitle', lang)}</h2>
        <div className="stack" style={{ maxWidth: 720 }}>
          {Array.from({ length: 7 }, (_, i) => <FAQItem key={i} index={i} lang={lang} />)}
        </div>
      </section>

      <footer style={{ marginTop: 28 }}>
        <nav className="links">
          <a href="/vocabulary/">{t('footerVocabulary', lang)}</a>
          <a href="/guides/">{t('footerGuides', lang)}</a>
          <a href="/printable-flashcards/">{t('footerFlashcards', lang)}</a>
          <a href="/about/">{t('footerAbout', lang)}</a>
        </nav>
        <div className="links">
          <button onClick={onPrivacy}>{t('privacyPolicy', lang)}</button>
          <button onClick={onTerms}>{t('termsOfService', lang)}</button>
        </div>
      </footer>
    </div>
  );
}
