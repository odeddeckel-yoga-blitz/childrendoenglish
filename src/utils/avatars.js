/** @module avatars — the twelve player pictures: our own drawings since 12-25 (owner: no emojis, avatars included).
 *
 *  A player's record still holds the sign it was saved with ("was"), and a new choice is saved the same way. So an old player
 *  keeps the same animal as a drawing, a file exported on another device still fits, and going back a version loses nothing.
 *  The sign itself is never shown. Drawings: scripts/art/avatars.mjs → public/images/avatars/<id>.svg. */
export const AVATARS = [
  { id: 'fox', was: '\u{1F98A}', en: 'fox', he: 'שועל', es: 'zorro' },
  { id: 'cat', was: '\u{1F431}', en: 'cat', he: 'חתול', es: 'gato' },
  { id: 'lion', was: '\u{1F981}', en: 'lion', he: 'אריה', es: 'león' },
  { id: 'dog', was: '\u{1F436}', en: 'dog', he: 'כלב', es: 'perro' },
  { id: 'unicorn', was: '\u{1F984}', en: 'unicorn', he: 'חד־קרן', es: 'unicornio' },
  { id: 'panda', was: '\u{1F43C}', en: 'panda', he: 'פנדה', es: 'panda' },
  { id: 'frog', was: '\u{1F438}', en: 'frog', he: 'צפרדע', es: 'rana' },
  { id: 'butterfly', was: '\u{1F98B}', en: 'butterfly', he: 'פרפר', es: 'mariposa' },
  { id: 'star', was: '\u{1F31F}', en: 'star', he: 'כוכב', es: 'estrella' },
  { id: 'rocket', was: '\u{1F680}', en: 'rocket', he: 'רקטה', es: 'cohete' },
  { id: 'palette', was: '\u{1F3A8}', en: 'paint', he: 'צבעים', es: 'pinturas' },
  { id: 'note', was: '\u{1F3B5}', en: 'music', he: 'מוזיקה', es: 'música' },
];
/** The picture of a saved avatar. Anything else (a player without one, the first version's plain star) is the star. */
export const avatarOf = (saved) => AVATARS.find((a) => a.was === saved || a.id === saved) || AVATARS.find((a) => a.id === 'star');
export const avatarSrc = (saved) => `/images/avatars/${avatarOf(saved).id}.svg`;
export const avatarName = (saved, lang = 'en') => { const a = avatarOf(saved); return a[lang] || a.en; };
