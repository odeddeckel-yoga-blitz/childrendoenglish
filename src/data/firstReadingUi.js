// Hebrew of /he/first-reading/ (scripts/build-first-reading-page.mjs). Drafts until the owner has read them.
export const FIRST_READING_PATH = '/he/first-reading/';
// true = noindex, not in the sitemap, linked from nowhere. Flip in the ship commit, after the owner's read.
export const FIRST_READING_HOLD = true;
export const FIRST_READING_UI = {
  title: 'קריאה ראשונה באנגלית: {n} סיפורים קצרים לילדים, עם השמעה והדפסה | Children Do English',
  description: '{n} סיפורים קצרים באנגלית לילדים שמתחילים לקרוא. בכל סיפור צליל חדש ומילים שאפשר לקרוא לבד, עם השמעה ודפים להדפסה. חינם, בלי הרשמה.',
  h1: 'קריאה ראשונה באנגלית',
  intro: '{n} סיפורים קצרים שאפשר לקרוא לבד. הסיפורים מסודרים לפי הצלילים של המשחק Read It!: בכל סיפור צליל חדש, ומילים שבנויות מהצלילים שכבר למדנו.',
  how: 'קודם קוראים לבד. נתקעתם? לחצו על המילה כדי לשמוע אותה.',
  pick: 'בחרו צליל',
  sound: 'הצליל החדש: {s}, כמו ב-{w}',
  sight: 'מילים נפוצות שכדאי להכיר לפני הקריאה: {list}',
  listen: 'הקשיבו לסיפור', stop: 'עצירה', slow: 'לאט יותר',
  game: 'לתרגול הצלילים במשחק Read It!',
  more: 'לקטעי קריאה ארוכים יותר',
  print: 'הדפסת כל הסיפורים', printName: 'שם:', printDraw: 'קוראים את הסיפור ומציירים אותו:',
  footerNote: 'את הסיפורים כתבנו אנחנו. ההשמעה היא קול ממוחשב.',
  card: 'קריאה ראשונה באנגלית', cardSub: '{n} סיפורים קצרים לקריאה לבד',
};
// [the letters shown, an example word every story of the pattern may use]
export const PATTERN_SHOW = {
  a: ['a', 'cat'], i: ['i', 'pig'], o: ['o', 'dog'], u: ['u', 'bus'], e: ['e', 'red'],
  a_e: ['a_e', 'cake'], i_e: ['i_e', 'kite'], o_e: ['o_e', 'phone'], sh_ch: ['sh, ch', 'ship'], th_ck: ['th, ck', 'duck'],
};
