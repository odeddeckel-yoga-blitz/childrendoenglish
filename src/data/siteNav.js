// The header of the hub pages (scripts/hub/shell.mjs) and of the app's first screens (src/components/AppHeader.jsx): one table,
// so a child who goes from the home page to the app sees the same logo and the same menu.
/** The words of the header; scripts/hub/text.mjs takes them from here. */
export const NAV_WORDS = {
  en: { navGames: 'Games', navTopics: 'Topics', navLearn: 'Learn words', navTeachers: 'Teachers', navLabel: 'Main', skip: 'Skip to content' },
  he: { navGames: 'משחקים', navTopics: 'נושאים', navLearn: 'תרגול מילים', navTeachers: 'למורים', navLabel: 'תפריט ראשי', skip: 'דילוג לתוכן' },
  // the words the header of the Spanish pages already uses (SITE_HEAD.es in scripts/generate-seo-pages.js); the hub has no Spanish
  es: { navGames: 'Juegos', navCards: 'Tarjetas', navLabel: 'Navegación del sitio' },
};
export const NAV = {
  en: { home: '/', links: [['/games/', 'navGames'], ['/games/#topics', 'navTopics'], ['/app?practice=mix', 'navLearn'], ['/teachers/', 'navTeachers']], other: ['/he/', 'he', 'עברית'] },
  he: { home: '/he/', links: [['/he/english-games/', 'navGames'], ['/he/english-games/#topics', 'navTopics'], ['/app?practice=mix&lang=he', 'navLearn'], ['/he/#teachers', 'navTeachers']], other: ['/', 'en', 'English'] },
  es: { home: '/es/', links: [['/es/primaria/#games-h', 'navGames'], ['/printable-flashcards/spanish/', 'navCards']] },
};
