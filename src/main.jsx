import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';
import './practice.css';
import { installDomTranslateGuard, pageTranslated } from './utils/domTranslateGuard';
import { loadLocale } from './utils/i18n';
import { firstLang } from './utils/storage';

installDomTranslateGuard();

// Lazy-load Sentry after initial render to reduce main bundle.
// Errors only — no performance tracing — so crash reporting stays anonymous
// and consistent with the "no tracking" positioning.
if (import.meta.env.PROD) {
  const initSentry = () => Promise.all([import('./utils/sentry'), import('./utils/sentryScrub')]).then(([{ init, setTag }, scrub]) => {
    init({
      dsn: import.meta.env.VITE_SENTRY_DSN || '',
      sendDefaultPii: false,
      // no session pings: BrowserSession would report every app load and route change once a release is set (trust audit 11-20)
      integrations: (defaults) => defaults.filter((i) => i.name !== 'BrowserSession'),
      // no profile names in a crash report: no tap/console breadcrumbs, saved names replaced (utils/sentryScrub.js)
      beforeBreadcrumb: scrub.beforeBreadcrumb,
      beforeSend: (event) => {
        const translated = pageTranslated();
        if (scrub.fromTranslationOnly(event, translated === 'yes')) return null; // the browser's translation crashed, not this page
        event.tags = { ...event.tags, translated };
        return scrub.beforeSend(event);
      },
    });
    setTag('appVersion', '1.0.0');
  });
  (typeof requestIdleCallback === 'function' ? requestIdleCallback : (fn) => setTimeout(fn, 3000))(initSentry);
}

// A root boundary: an error outside App's own per-screen boundary (e.g. a hook on start-up) used to unmount the
// whole root and leave a white screen (audit 11-18). The card's button reloads, since App itself failed.
const rootLang = (() => {
  const q = new URLSearchParams(window.location.search).get('lang') || document.documentElement.lang || '';
  return ['he', 'es'].includes(q.slice(0, 2)) ? q.slice(0, 2) : 'en';
})();

const start = () => ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary lang={rootLang} onReset={() => window.location.reload()}>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);

// A Hebrew or Spanish reader: the texts first, then the app (the logo stands there meanwhile), so the screen does not come up in
// English and change under the reader. No longer than 3 s: without the texts the app starts in English, as before.
const lang = firstLang();
if (lang === 'en') start();
else Promise.race([loadLocale(lang).catch(() => {}), new Promise((r) => setTimeout(r, 3000))]).then(start);
