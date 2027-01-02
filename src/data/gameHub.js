// What the hub pages (/, /he/, /games/, /games/<topic>/) say about each game: one line, the skill, the grades it fits,
// three pictures and a colour. Which games exist comes from arcadeGames.js, the order from the play counts at build time.
// since: the day a new game goes live; for 30 days it wears "New" and leads Start here (set it again on the real day).
// A game without an entry here fails src/__tests__/hub.test.js.
// hard: 1 easiest .. 5; the next game is chosen by it and by the skill (public/games/fit.js; next-game.js has a tested copy).
// pics: word ids (public/images/<id>.webp) or @<name> = our own drawing (scripts/hub/art.mjs). No emojis anywhere.

/** The grade buttons. The key is what the browser remembers (cde_grade); the four groups do not overlap. */
export const GRADE_GROUPS = [
  { key: 'g12', grades: [1, 2], en: 'Grades 1-2', he: ['כיתות', 'א׳-ב׳'] },
  { key: 'g3', grades: [3], en: 'Grade 3', he: ['כיתה', 'ג׳'] },
  { key: 'g4', grades: [4], en: 'Grade 4', he: ['כיתה', 'ד׳'] },
  { key: 'g56', grades: [5, 6], en: 'Grades 5-6', he: ['כיתות', 'ה׳-ו׳'] },
];

export const SKILLS = [
  { key: 'listening', art: 'ear', en: 'Listening', he: 'הבנת הנשמע' },
  { key: 'letters', art: 'abc', en: 'Letters and sounds', he: 'אותיות וצלילים' },
  { key: 'reading', art: 'page', en: 'Reading', he: 'קריאה' },
  { key: 'spelling', art: 'pencil', en: 'Spelling', he: 'איות' },
  { key: 'meaning', art: 'sort', en: 'Word meaning', he: 'משמעות מילים' },
  { key: 'sentences', art: 'talk', en: 'Sentences', he: 'משפטים' },
];

const C = { blue: '#bfe0ff', yellow: '#ffd968', orange: '#ffcf9e', pink: '#ffc1d6', violet: '#e0ccff', coral: '#ffb8a6', green: '#c9efb8', mint: '#b9ecdf' };

// THE DAY Robot Chef and Treasure Map go live. Set this one line on the real day; until then they count as new anyway.
export const PAIR_SINCE = '2026-12-28';
// the same for Who Is It? and Word in the Wall
export const WHO_WALL_SINCE = '2027-01-03';
// the same for the three grammar games
export const GRAMMAR_SINCE = '2027-01-03';

// the same for Am, Is or Are? and Have or Has?: A PLACEHOLDER until the day is known; change only this line
export const BE_HAVE_SINCE = '2027-01-17';

export const GAME_HUB = {
  'word-zapper': { skill: 'listening', grades: [1, 6], hard: 3, color: C.blue, pics: ['rocket', 'cow', 'apple'], en: 'Hear it, zap it!', he: 'שומעים מילה ותופסים את התמונה' },
  'category-conveyor': { skill: 'meaning', grades: [1, 6], hard: 3, color: C.orange, pics: ['penguin', 'pizza', 'hat'], en: 'Sort it before it slides away', he: 'ממיינים לפני שזה נוסע' },
  'spelling-forge': { skill: 'spelling', grades: [3, 6], hard: 5, color: C.pink, pics: ['duck', 'book', 'dog'], en: 'Build the word letter by letter', he: 'בונים מילה אות אחרי אות' },
  'letter-twins': { skill: 'letters', grades: [1, 4], hard: 3, color: C.yellow, pics: ['bear', 'dog', 'moon'], en: 'b or d? m or w?', he: 'b או d? m או w?' },
  'sound-pairs': { skill: 'listening', grades: [3, 6], hard: 4, color: C.mint, pics: ['boat', 'sheep', 'fish'], en: 'Ship or sheep? Listen well', he: 'שתי מילים דומות. מה שמעתם?' },
  'read-it': { skill: 'reading', grades: [2, 5], hard: 4, color: C.violet, pics: ['cat', 'pig', 'bed'], en: 'Read a word, tap its picture', he: 'קוראים מילה ולוחצים על התמונה' },
  'rhyme-time': { skill: 'letters', grades: [1, 4], hard: 3, color: C.coral, pics: ['cat', 'hat', 'moon'], en: 'Which picture rhymes?', he: 'איזו תמונה מתחרזת?' },
  'odd-one-out': { skill: 'meaning', grades: [1, 6], hard: 2, color: C.coral, pics: ['cat', 'banana', 'lion'], en: 'Which one is different?', he: 'מי לא שייך?' },
  'word-memory': { skill: 'reading', grades: [2, 6], hard: 2, color: C.violet, pics: ['cat', 'ball', 'banana'], en: 'Find the pairs', he: 'מוצאים את הזוגות' },
  'missing-letter': { skill: 'spelling', grades: [2, 5], hard: 4, color: C.yellow, pics: ['zebra', 'cat', 'sun'], en: 'One letter is gone. Which?', he: 'אות אחת נעלמה. איזו?' },
  'picture-bingo': { skill: 'listening', grades: [1, 4], hard: 1, color: C.yellow, pics: ['pizza', 'lion', 'bus'], en: 'Listen and fill your card', he: 'מקשיבים וממלאים את הלוח' },
  opposites: { skill: 'meaning', grades: [1, 4], hard: 2, color: C.blue, pics: ['elephant', 'mouse', 'snow'], en: 'Hot or cold? Big or small?', he: 'חם או קר? גדול או קטן?' },
  'true-or-false': { skill: 'reading', grades: [2, 5], hard: 4, color: C.green, pics: ['dog', 'cake', 'car'], en: 'Read the sentence. Is it true?', he: 'קוראים משפט. זה נכון?' },
  feelings: { skill: 'meaning', grades: [1, 5], hard: 3, color: C.pink, pics: ['happy', 'sad', 'surprised'], en: 'Match the word to the face', he: 'מתאימים מילה לפרצוף' },
  'sentence-builder': { skill: 'sentences', grades: [3, 6], hard: 5, color: C.mint, pics: ['cat', 'tree', 'book'], en: 'Put the words in order', he: 'מסדרים את המילים למשפט' },
  'beginning-sounds': { skill: 'letters', grades: [1, 3], hard: 2, color: C.orange, pics: ['bus', 'moon', 'fish'], en: 'Which one starts with B?', he: 'מה מתחיל ב-B?' },
  'simon-says': { skill: 'listening', grades: [1, 4], hard: 1, color: C.green, pics: ['monkey', 'frog', 'horse'], en: 'Do it only when Simon says', he: 'עושים רק מה שסיימון אומר' },
  'letter-drop': { skill: 'spelling', grades: [2, 5], hard: 4, color: C.blue, pics: ['cat', 'star', 'fish'], en: 'Catch the letters in order', he: 'תופסים את האותיות לפי הסדר' },
  'shopping-list': { skill: 'listening', grades: [1, 5], hard: 4, color: C.green, pics: ['milk', 'bread', 'cheese'], en: 'Hear the list, fill the basket', he: 'שומעים רשימה וממלאים את הסל' },
  'three-blue-cats': { since: '2026-12-27', skill: 'sentences', grades: [2, 6], hard: 3, color: C.green, pics: ['@blueCat', '@blueCat', '@blueCat'], en: 'Tell the world what to do', he: 'אומרים לעולם מה לעשות' },
  'robot-chef': { since: PAIR_SINCE, skill: 'sentences', grades: [2, 6], hard: 4, color: C.orange, pics: ['@robot', 'cake', 'tomato'], en: 'Tell the robot what to cook', he: 'אומרים לרובוט מה לבשל' },
  'treasure-map': { since: PAIR_SINCE, skill: 'listening', grades: [2, 6], hard: 3, color: C.blue, pics: ['@house', '@tree', '@key'], en: 'Hear the way, find the treasure', he: 'שומעים את הדרך ומוצאים אוצר' },
  'who-is-it': { since: WHO_WALL_SINCE, skill: 'sentences', grades: [2, 6], hard: 4, color: C.yellow, pics: ['@girlhat', '@boyglasses', '@girlred'], en: 'Ask and find the child', he: 'שואלים ומוצאים את הילד או הילדה' },
  'word-in-the-wall': { since: WHO_WALL_SINCE, skill: 'letters', grades: [2, 6], hard: 4, color: C.blue, pics: ['@blockH', '@blockU', '@blockT'], en: 'Change one letter, run through', he: 'מחליפים אות אחת ועוברים את הקיר' },
  'where-is-it': { since: GRAMMAR_SINCE, skill: 'sentences', grades: [2, 5], hard: 3, color: C.blue, pics: ['@catBox', '@ballTable', '@bookChair'], en: 'In, on, under: find the cat', he: 'איפה החתול? in, on או under' },
  'pronoun-swap': { since: GRAMMAR_SINCE, skill: 'sentences', grades: [3, 6], hard: 4, color: C.mint, pics: ['boy', 'girl', '@swap'], en: 'He, she, it or they?', he: 'he, she, it או they?' },
  'yesterday-i': { since: GRAMMAR_SINCE, skill: 'sentences', grades: [4, 6], hard: 5, color: C.coral, pics: ['@calBack', 'soccer', '@calNow'], en: 'Yesterday or now? Pick the verb', he: 'אתמול או עכשיו? בוחרים את הפועל' },
  'am-is-are': { since: BE_HAVE_SINCE, skill: 'sentences', grades: [4, 5], hard: 4, color: C.yellow, pics: ['girl', 'cat', 'boy'], en: 'I am, she is, they are', he: 'am, is או are?' },
  'have-or-has': { since: BE_HAVE_SINCE, skill: 'sentences', grades: [4, 5], hard: 4, color: C.violet, pics: ['kite', 'dog', 'balloon'], en: 'I have, she has. And is?', he: 'have או has? ומתי is?' },
};

export const fitsGrades = (id, grades) => {
  const [lo, hi] = GAME_HUB[id].grades;
  return grades.some((g) => g >= lo && g <= hi);
};
