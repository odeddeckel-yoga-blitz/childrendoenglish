import { useState, useRef, useEffect } from 'react';
import { Globe } from 'lucide-react';
import { LANGS, t } from '../utils/i18n';

/**
 * Compact language picker — a Globe button that opens a small popover listing
 * every ready language in its own name (on a phone the button shows only the globe). Used in the header of the
 * start page and of the menu (AppHeader.jsx). Selection is delegated up (App owns uiLanguage state).
 */
export default function LanguagePicker({ lang = 'en', onSelectLanguage }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const ready = LANGS.filter((l) => l.ready !== false);
  const current = ready.find((l) => l.code === lang) || ready[0];

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Language: ${current.native}`}
        className="lng"
      >
        <Globe aria-hidden="true" />
        <span className="n">{current.native}</span>
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label={t('languageListLabel', lang)}
          className="absolute end-0 mt-1 z-30 min-w-40 rounded-2xl bg-white dark:bg-slate-800
                     border-2 border-slate-200 dark:border-slate-700 shadow-lg overflow-hidden"
        >
          {ready.map((l) => (
            <li key={l.code}>
              <button
                role="option"
                aria-selected={l.code === lang}
                onClick={() => { setOpen(false); if (l.code !== lang) onSelectLanguage(l.code); }}
                dir={l.rtl ? 'rtl' : 'ltr'}
                className={`w-full text-start px-4 min-h-12 text-base flex items-center gap-2
                            hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors
                            ${l.code === lang ? 'font-bold text-blue-600 dark:text-blue-300' : 'text-slate-700 dark:text-slate-200'}`}
              >
                {l.native}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
