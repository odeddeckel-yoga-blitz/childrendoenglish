import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { t } from '../utils/i18n';

// Vercel sends "immutable, one year" on 404s under /assets/ too (vercel.json headers match the path, not the status), so
// a chunk that was missing for a moment during a deploy stays missing for this browser, reload or not (12-22). Ask for
// the failed file again past the HTTP cache, which replaces the stored 404. The error names the file in Chrome and
// Firefox; Safari's does not, and the missing file can also be one the chunk imports, so the files Vite preloaded for it
// are checked too: a plain fetch first (instant from the cache), past the cache only if that one is bad.
const REFETCH_MAX_MS = 5000;
export function refetchChunks(error) {
  const named = String(error?.message || error).match(/https?:\/\/[^\s'"]+\/assets\/[^\s'"]+/)?.[0];
  const linked = [...document.querySelectorAll('link[rel$="preload"][href*="/assets/"]')].map((l) => l.href);
  const again = (url) => fetch(url, { cache: 'reload' });
  const files = [...new Set([named, ...linked])].filter((u) => u && new URL(u).origin === window.location.origin);
  const all = files.map((u) => (u === named ? again(u) : fetch(u).then((res) => (res.ok ? res : again(u)))));
  return Promise.race([Promise.allSettled(all), new Promise((done) => setTimeout(done, REFETCH_MAX_MS))]);
}

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  // A deploy invalidates the hashed lazy-chunk filenames; a tab still holding
  // the previous shell (PWA registerType:'prompt' keeps them alive for a long
  // time) then fails its next dynamic import and lands here. A single reload
  // fetches the fresh shell + matching chunks, so recover automatically
  // instead of showing the error card (user-reported crash, Sep 2026).
  static isStaleChunkError(error) {
    return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError/i
      .test(String(error?.message || error));
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
    if (ErrorBoundary.isStaleChunkError(error)) {
      let reloaded;
      try {
        reloaded = sessionStorage.getItem('cde-chunk-reload') === '1';
        if (!reloaded) sessionStorage.setItem('cde-chunk-reload', '1');
      } catch { reloaded = true; /* storage unavailable: no way to count, so the error card, never a reload loop */ }
      const refetched = refetchChunks(error); // also after the one reload: it repairs the cache for the next visit
      if (!reloaded) {
        this.setState({ recovering: true });
        refetched.then(() => window.location.reload());
        return; // don't report the transient stale-chunk case to Sentry
      }
    }
    import('../utils/sentry').then(({ captureException }) => {
      captureException(error, { extra: errorInfo });
    }).catch(() => {});
  }

  render() {
    if (this.state.recovering) {
      return (
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      );
    }
    if (this.state.hasError) {
      const lang = this.props.lang || 'en';
      return (
        <div className="flex items-center justify-center min-h-[50vh] p-6">
          <div className="glass rounded-2xl p-8 max-w-md text-center space-y-4 border border-rose-200">
            <div className="w-16 h-16 mx-auto bg-rose-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-rose-500" />
            </div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">{t('errorTitle', lang)}</h2>
            <p className="text-slate-500 text-sm">
              {t('errorGeneric', lang)}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                this.props.onReset?.();
              }}
              className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-semibold
                         hover:bg-blue-700 active:scale-95 transition-all"
            >
              {t('backToMenuBtn', lang)}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
