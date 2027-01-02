// What the hub pages (/, /he/, /games/, /games/<topic>/) say about each game: one line, the skill, the grades it fits,
// three pictures and a colour. Which games exist comes from arcadeGames.js, the order from the play counts at build time.
// since: the day a new game goes live; for 30 days it wears "New" and leads Start here (set it again on the real day).
// A game without an entry here fails src/__tests__/hub.test.js.
// grades: the TRUE span, read from the levels: [the lowest grade the first level is meant for, the highest grade for which the hardest
//   level is still practice]. A grade button shows a game only when its grades meet the span, so a game never says "5-6" without a level for it.
// levels: how many levels the game has (checked against the game's own page and data).
// from: the level a NEW child of that grade button starts at (1 = the first). A button has an entry exactly when it meets the span; grades
//   1-2 and "no grade" never have one: they always start at level 1. Read by the games through public/games/grade-start.js
//   (node scripts/gen-grade-start.mjs writes it; src/__tests__/gradeStart.test.js fails when it is stale).
// hard: 1 easiest .. 5, how hard the English is where most of the game's levels are; always inside the span (grade 6 counts as 5), so
//   a game for grades 2-3 is never "5". The next game is chosen by it and by the skill (public/games/fit.js; next-game.js has a tested copy).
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
// the same for Letter Trail
export const LETTER_TRAIL_SINCE = '2027-01-04';

export const GAME_HUB = {
  'word-zapper': { skill: 'listening', grades: [1, 4], hard: 3, levels: 8, from: { g3: 2, g4: 4 }, color: C.blue, pics: ['rocket', 'cow', 'apple'], en: 'Hear it, zap it!', he: 'שומעים מילה ותופסים את התמונה' },
  'category-conveyor': { skill: 'meaning', grades: [1, 3], hard: 3, levels: 8, from: { g3: 1 }, color: C.orange, pics: ['penguin', 'pizza', 'hat'], en: 'Sort it before it slides away', he: 'ממיינים לפני שזה נוסע' },
  'spelling-forge': { skill: 'spelling', grades: [2, 6], hard: 5, levels: 8, from: { g3: 1, g4: 3, g56: 5 }, color: C.pink, pics: ['duck', 'book', 'dog'], en: 'Build the word letter by letter', he: 'בונים מילה אות אחרי אות' },
  'letter-twins': { skill: 'letters', grades: [1, 3], hard: 3, levels: 4, from: { g3: 1 }, color: C.yellow, pics: ['bear', 'dog', 'moon'], en: 'b or d? m or w?', he: 'b או d? m או w?' },
  'sound-pairs': { skill: 'listening', grades: [3, 6], hard: 4, levels: 7, from: { g3: 1, g4: 1, g56: 1 }, color: C.mint, pics: ['boat', 'sheep', 'fish'], en: 'Ship or sheep? Listen well', he: 'שתי מילים דומות. מה שמעתם?' },
  'read-it': { skill: 'reading', grades: [1, 3], hard: 2, levels: 10, from: { g3: 1 }, color: C.violet, pics: ['cat', 'pig', 'bed'], en: 'Read a word, tap its picture', he: 'קוראים מילה ולוחצים על התמונה' },
  'rhyme-time': { skill: 'letters', grades: [2, 3], hard: 3, levels: 3, from: { g3: 1 }, color: C.coral, pics: ['cat', 'hat', 'moon'], en: 'Which picture rhymes?', he: 'איזו תמונה מתחרזת?' },
  'odd-one-out': { skill: 'meaning', grades: [1, 4], hard: 2, levels: 3, from: { g3: 2, g4: 3 }, color: C.coral, pics: ['cat', 'banana', 'lion'], en: 'Which one is different?', he: 'מי לא שייך?' },
  'word-memory': { skill: 'reading', grades: [1, 4], hard: 2, levels: 3, from: { g3: 2, g4: 3 }, color: C.violet, pics: ['cat', 'ball', 'banana'], en: 'Find the pairs', he: 'מוצאים את הזוגות' },
  'missing-letter': { skill: 'spelling', grades: [1, 3], hard: 3, levels: 3, from: { g3: 1 }, color: C.yellow, pics: ['zebra', 'cat', 'sun'], en: 'One letter is gone. Which?', he: 'אות אחת נעלמה. איזו?' },
  'picture-bingo': { skill: 'listening', grades: [1, 4], hard: 1, levels: 3, from: { g3: 2, g4: 3 }, color: C.yellow, pics: ['pizza', 'lion', 'bus'], en: 'Listen and fill your card', he: 'מקשיבים וממלאים את הלוח' },
  opposites: { skill: 'meaning', grades: [2, 4], hard: 2, levels: 3, from: { g3: 1, g4: 2 }, color: C.blue, pics: ['elephant', 'mouse', 'snow'], en: 'Hot or cold? Big or small?', he: 'חם או קר? גדול או קטן?' },
  'true-or-false': { skill: 'reading', grades: [2, 3], hard: 2, levels: 3, from: { g3: 1 }, color: C.green, pics: ['dog', 'cake', 'car'], en: 'Read the sentence. Is it true?', he: 'קוראים משפט. זה נכון?' },
  feelings: { skill: 'meaning', grades: [2, 4], hard: 3, levels: 3, from: { g3: 1, g4: 2 }, color: C.pink, pics: ['happy', 'sad', 'surprised'], en: 'Match the word to the face', he: 'מתאימים מילה לפרצוף' },
  'sentence-builder': { skill: 'sentences', grades: [2, 3], hard: 3, levels: 3, from: { g3: 1 }, color: C.mint, pics: ['cat', 'tree', 'book'], en: 'Put the words in order', he: 'מסדרים את המילים למשפט' },
  'beginning-sounds': { skill: 'letters', grades: [1, 2], hard: 2, levels: 3, from: {}, color: C.orange, pics: ['bus', 'moon', 'fish'], en: 'Which one starts with B?', he: 'מה מתחיל ב-B?' },
  'simon-says': { skill: 'listening', grades: [2, 4], hard: 2, levels: 3, from: { g3: 1, g4: 2 }, color: C.green, pics: ['monkey', 'frog', 'horse'], en: 'Do it only when Simon says', he: 'עושים רק מה שסיימון אומר' },
  'letter-drop': { skill: 'spelling', grades: [1, 3], hard: 3, levels: 3, from: { g3: 2 }, color: C.blue, pics: ['cat', 'star', 'fish'], en: 'Catch the letters in order', he: 'תופסים את האותיות לפי הסדר' },
  'shopping-list': { skill: 'listening', grades: [2, 4], hard: 4, levels: 3, from: { g3: 1, g4: 2 }, color: C.green, pics: ['milk', 'bread', 'cheese'], en: 'Hear the list, fill the basket', he: 'שומעים רשימה וממלאים את הסל' },
  'three-blue-cats': { since: '2026-12-27', skill: 'sentences', grades: [2, 5], hard: 3, levels: 8, from: { g3: 1, g4: 4, g56: 6 }, color: C.green, pics: ['@blueCat', '@blueCat', '@blueCat'], en: 'Tell the world what to do', he: 'אומרים לעולם מה לעשות' },
  'robot-chef': { since: PAIR_SINCE, skill: 'sentences', grades: [2, 6], hard: 4, levels: 9, from: { g3: 1, g4: 4, g56: 7 }, color: C.orange, pics: ['@robot', 'cake', 'tomato'], en: 'Tell the robot what to cook', he: 'אומרים לרובוט מה לבשל' },
  'treasure-map': { since: PAIR_SINCE, skill: 'listening', grades: [2, 6], hard: 3, levels: 7, from: { g3: 1, g4: 2, g56: 4 }, color: C.blue, pics: ['@house', '@tree', '@key'], en: 'Hear the way, find the treasure', he: 'שומעים את הדרך ומוצאים אוצר' },
  'who-is-it': { since: WHO_WALL_SINCE, skill: 'sentences', grades: [3, 5], hard: 4, levels: 8, from: { g3: 1, g4: 2, g56: 4 }, color: C.yellow, pics: ['@girlhat', '@boyglasses', '@girlred'], en: 'Ask and find the child', he: 'שואלים ומוצאים את הילד או הילדה' },
  'word-in-the-wall': { since: WHO_WALL_SINCE, skill: 'letters', grades: [1, 3], hard: 3, levels: 11, from: { g3: 1 }, color: C.blue, pics: ['@blockH', '@blockU', '@blockT'], en: 'Change one letter, run through', he: 'מחליפים אות אחת ועוברים את הקיר' },
  'where-is-it': { since: GRAMMAR_SINCE, skill: 'sentences', grades: [2, 4], hard: 3, levels: 3, from: { g3: 1, g4: 2 }, color: C.blue, pics: ['@catBox', '@ballTable', '@bookChair'], en: 'In, on, under: find the cat', he: 'איפה החתול? in, on או under' },
  'pronoun-swap': { since: GRAMMAR_SINCE, skill: 'sentences', grades: [3, 5], hard: 4, levels: 3, from: { g3: 1, g4: 1, g56: 2 }, color: C.mint, pics: ['boy', 'girl', '@swap'], en: 'He, she, it or they?', he: 'he, she, it או they?' },
  'letter-trail': { since: LETTER_TRAIL_SINCE, skill: 'letters', grades: [1, 2], hard: 1, levels: 13, from: {}, color: C.mint, pics: ['@snail', '@trailA', '@trailB'], en: 'Trace a letter, then write it', he: 'עוברים על האות ואז כותבים לבד' },
  'yesterday-i': { since: GRAMMAR_SINCE, skill: 'sentences', grades: [4, 6], hard: 5, levels: 3, from: { g4: 1, g56: 1 }, color: C.coral, pics: ['@calBack', 'soccer', '@calNow'], en: 'Yesterday or now? Pick the verb', he: 'אתמול או עכשיו? בוחרים את הפועל' },
};

/** The part of the 1..5 scale a span covers: `hard` must lie in it. */
export const hardRange = ([lo, hi]) => [Math.min(lo, 5), Math.min(hi, 5)];
/** The buttons whose children can get a first level above "no grade": every one but grades 1-2. */
export const START_KEYS = GRADE_GROUPS.map((g) => g.key).filter((k) => k !== 'g12');
/** Where a new child of this grade button starts (1 = the first level); 0 = the game has nothing for that button. */
export const firstLevel = (id, key) => GAME_HUB[id]?.from?.[key] || 0;

export const fitsGrades = (id, grades) => {
  const [lo, hi] = GAME_HUB[id].grades;
  return grades.some((g) => g >= lo && g <= hi);
};
