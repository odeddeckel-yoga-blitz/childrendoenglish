// Hebrew topic word pages (/he/english-words/<slug>/): topics Hebrew searchers type
// as "<topic> באנגלית" with no CDE page yet (autocomplete 10-31). Our OWN lists,
// glosses and example sentences (not copied from any curriculum list).
//   wordId → a CDE app word (photo + its own example sentence)
//   no wordId → a page-only word: audio rendered with Piper and whisper-checked
// Body parts are not here: most of those words are on the never-re-add list.
export const HE_TOPICS = [
  {
    slug: 'days-of-the-week', name: 'ימות השבוע', query: 'ימות השבוע באנגלית',
    intro: 'שבעת ימי השבוע באנגלית, לפי הסדר של השבוע בישראל: מיום ראשון עד שבת. באנגלית כותבים את שמות הימים תמיד באות גדולה.',
    words: [
      { en: 'Sunday', he: 'יום ראשון', ex: 'On Sunday we go back to school.' },
      { en: 'Monday', he: 'יום שני', ex: 'I have art class on Monday.' },
      { en: 'Tuesday', he: 'יום שלישי', ex: 'We play soccer on Tuesday.' },
      { en: 'Wednesday', he: 'יום רביעי', ex: 'Wednesday is in the middle of the week.' },
      { en: 'Thursday', he: 'יום חמישי', ex: 'On Thursday I visit my grandma.' },
      { en: 'Friday', he: 'יום שישי', ex: 'On Friday we eat dinner together.' },
      { en: 'Saturday', he: 'שבת', ex: 'On Saturday we go to the park.' },
    ],
  },
  {
    slug: 'months', name: 'חודשי השנה', query: 'חודשי השנה באנגלית',
    intro: 'שנים עשר חודשי השנה באנגלית, מינואר ועד דצמבר. גם שמות החודשים נכתבים באנגלית באות גדולה.',
    words: [
      { en: 'January', he: 'ינואר', ex: 'January is the first month of the year.' },
      { en: 'February', he: 'פברואר', ex: 'February is a short month.' },
      { en: 'March', he: 'מרץ', ex: 'In March the flowers start to grow.' },
      { en: 'April', he: 'אפריל', ex: 'It rains a little in April.' },
      { en: 'May', he: 'מאי', ex: 'My birthday is in May.' },
      { en: 'June', he: 'יוני', ex: 'School ends in June.' },
      { en: 'July', he: 'יולי', ex: 'In July it is very hot.' },
      { en: 'August', he: 'אוגוסט', ex: 'We go to the beach in August.' },
      { en: 'September', he: 'ספטמבר', ex: 'School starts in September.' },
      { en: 'October', he: 'אוקטובר', ex: 'In October the leaves fall.' },
      { en: 'November', he: 'נובמבר', ex: 'November is a cool month.' },
      { en: 'December', he: 'דצמבר', ex: 'December is the last month of the year.' },
    ],
  },
  {
    slug: 'family', name: 'בני המשפחה', query: 'בני משפחה באנגלית',
    intro: 'איך אומרים אמא, אבא, אח, אחות, סבא וסבתא באנגלית — כל בני המשפחה, עם משפט לדוגמה לכל מילה.',
    words: [
      { en: 'mother', he: 'אמא', ex: 'My mother reads me a story.' },
      { en: 'father', he: 'אבא', ex: 'My father makes pancakes.' },
      { en: 'sister', he: 'אחות', ex: 'My sister is seven years old.' },
      { en: 'brother', he: 'אח', ex: 'My brother likes to play football.' },
      { en: 'grandmother', he: 'סבתא', ex: 'My grandmother bakes cookies.' },
      { en: 'grandfather', he: 'סבא', ex: 'My grandfather tells funny jokes.' },
      { en: 'aunt', he: 'דודה', ex: 'My aunt lives near the sea.' },
      { en: 'uncle', he: 'דוד', ex: 'My uncle has a big dog.' },
      { en: 'cousin', he: 'בן דוד / בת דודה', ex: 'My cousin comes to play today.' },
      { en: 'son', he: 'בן', ex: 'Their son is in first grade.' },
      { en: 'daughter', he: 'בת', ex: 'Their daughter loves to draw.' },
      { en: 'parents', he: 'הורים', ex: 'My parents are at work.' },
      { en: 'family', he: 'משפחה', wordId: 'family' },
    ],
  },
  {
    slug: 'numbers-1-100', name: 'מספרים מ-1 עד 100', query: 'מספרים באנגלית',
    intro: 'המספרים באנגלית מאפס ועד עשרים, ואחר כך העשרות עד מאה. מ-13 עד 19 כולם נגמרים בסיומת \u200eteen\u200e, והעשרות — עשרים, שלושים, ארבעים ועד תשעים — נגמרות בסיומת \u200ety\u200e.',
    words: [
      ...['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'].map((w) => ({ wordId: w })),
      { en: 'thirteen', he: 'שלוש עשרה', ex: 'My sister is thirteen years old.' },
      { en: 'fourteen', he: 'ארבע עשרה', ex: 'There are fourteen kids in the pool.' },
      { wordId: 'fifteen' },
      { en: 'sixteen', he: 'שש עשרה', ex: 'The bus has sixteen seats.' },
      { en: 'seventeen', he: 'שבע עשרה', ex: 'I read seventeen pages today.' },
      { en: 'eighteen', he: 'שמונה עשרה', ex: 'We need eighteen cups for the party.' },
      { en: 'nineteen', he: 'תשע עשרה', ex: 'Nineteen birds sit on the wire.' },
      ...['twenty', 'thirty', 'forty', 'fifty', 'sixty'].map((w) => ({ wordId: w })),
      { en: 'seventy', he: 'שבעים', ex: 'My grandpa is seventy years old.' },
      { en: 'eighty', he: 'שמונים', ex: 'The book has eighty pages.' },
      ...['ninety', 'hundred'].map((w) => ({ wordId: w })),
    ],
  },
  {
    slug: 'abc', name: 'אותיות האלף-בית', query: 'אותיות באנגלית',
    intro: '26 האותיות של האלף-בית האנגלי, ולכל אות מילה עם תמונה שמתחילה בה — למשל \u200eA\u200e כמו \u200eapple\u200e ו-\u200eB\u200e כמו \u200eball\u200e.',
    letters: true,
    words: ['apple', 'ball', 'cat', 'dog', 'egg', 'fish', 'grapes', 'horse', 'icecream', 'juice', 'kite', 'lion', 'monkey',
      'nest', 'orange', 'pizza', 'queen', 'rabbit', 'sun', 'tree', 'umbrella', 'van', 'watch', 'xylophone', 'yellow', 'zebra']
      .map((w) => ({ wordId: w })),
  },
];

// Seasonal topic pages (C028, 11-23): same page as a topic above, but kept out of the HE_TOPICS "next topic" chain
// (the chain's last page is a he-headterms holdout) and listed first on the /he/english-words/ hub. Evergreen copy:
// no year or dates, so the page can stay up and come back every December. Secular wording: the holiday's lights,
// food, games and family, no religious claims. New page-only clips are Piper kristin-medium (public domain).
//   games → the "more games" row under the word table ([href, label]; English names are wrapped LTR by the builder)
export const HE_SEASONAL = [
  {
    slug: 'hanukkah', name: 'חנוכה', query: 'חנוכה באנגלית',
    intro: 'מילים באנגלית לחנוכה: נר, חנוכייה, סביבון, סופגנייה, לביבות ומתנה. לכל מילה יש הגייה, תרגום לעברית ומשפט לדוגמה, וכדאי לתרגל כמה דקות ביום בחופשת חנוכה.',
    games: [['/games/word-zapper/?lang=he', 'Word Zapper'], ['/games/spelling-forge/?lang=he', 'Spelling Forge'], ['/games/category-conveyor/?lang=he', 'Category Conveyor'], ['/he/english-games/food/', 'אוכל באנגלית'], ['/he/english-games/', 'כל המשחקים בעברית']],
    words: [
      { en: 'Hanukkah', he: 'חנוכה', ex: 'We say Happy Hanukkah to our friends.' },
      { wordId: 'candle', ex: 'I light one candle on the first night.' },
      { en: 'menorah', he: 'חנוכייה', ex: 'Our menorah stands by the window.' },
      { en: 'light', he: 'אור', ex: 'The candles give a warm light.' },
      { en: 'dreidel', he: 'סביבון', ex: 'I spin my dreidel on the table.' },
      { wordId: 'donut', ex: 'This donut has jam inside.' },
      { wordId: 'jam', ex: 'I like strawberry jam.' },
      { en: 'latkes', he: 'לביבות', ex: 'Grandma makes latkes for the family.' },
      { wordId: 'potato', ex: 'Dad grates a potato for the latkes.' },
      { en: 'oil', he: 'שמן', ex: 'We fry the latkes in hot oil.' },
      { wordId: 'olive', ex: 'This oil comes from an olive.' },
      { wordId: 'gift', ex: 'I wrap a gift for my brother.' },
      { wordId: 'chocolate', ex: 'We play dreidel for chocolate coins.' },
      { wordId: 'family', ex: 'My family lights the candles together.' },
      { wordId: 'eight', ex: 'Hanukkah has eight nights.' },
      { en: 'holiday', he: 'חג', ex: 'Hanukkah is a happy holiday.' },
      { en: 'winter', he: 'חורף', ex: 'Hanukkah comes in winter.' },
      { en: 'party', he: 'מסיבה', ex: 'Our class has a Hanukkah party.' },
      { en: 'song', he: 'שיר', ex: 'We sing a Hanukkah song.' },
    ],
  },
  {
    slug: 'purim', name: 'פורים', query: 'פורים באנגלית',
    gamesLabel: 'עוד משחקים לתרגול',
    intro: 'מילים באנגלית לפורים: תחפושת, מסכה, מסיבה, רעשן, אוזני המן, משלוח מנות ועוד. לכל מילה יש הגייה, תרגום לעברית ומשפט לדוגמה, וכדאי לתרגל כמה דקות ביום לפני החג.',
    games: [['/games/word-zapper/?lang=he', 'Word Zapper'], ['/games/spelling-forge/?lang=he', 'Spelling Forge'], ['/games/category-conveyor/?lang=he', 'Category Conveyor'], ['/he/english-games/food/', 'אוכל באנגלית'], ['/he/english-games/', 'כל המשחקים בעברית']],
    words: [
      { en: 'Purim', he: 'פורים', ex: 'We say Happy Purim to our friends.' },
      { en: 'costume', he: 'תחפושת', ex: 'I wear a funny costume to school.' },
      { wordId: 'mask', ex: 'My mask has a long nose.' },
      { wordId: 'crown', ex: 'The queen has a golden crown.' },
      { wordId: 'king', ex: 'My brother is a king in the play.' },
      { wordId: 'queen', ex: 'My sister is a queen in the play.' },
      { en: 'party', he: 'מסיבה', ex: 'Our class has a Purim party.' },
      { en: 'noisemaker', he: 'רעשן', ex: 'I spin my noisemaker and it is loud.' },
      { en: 'hamantaschen', he: 'אוזני המן', ex: 'Grandma bakes hamantaschen with jam.' },
      { wordId: 'cookie', ex: 'This cookie has a triangle shape.' },
      { en: 'basket', he: 'סל', ex: 'We put sweets in a basket.' },
      { wordId: 'gift', ex: 'I bring a gift to my neighbor.' },
      { en: 'friend', he: 'חבר', ex: 'My friend wears a clown costume.' },
      { en: 'clown', he: 'ליצן', ex: 'The clown makes us laugh.' },
      { en: 'parade', he: 'מצעד', ex: 'We watch the parade in the street.' },
      { en: 'dance', he: 'ריקוד', ex: 'We do a dance at the party.' },
      { en: 'song', he: 'שיר', ex: 'We sing a happy song.' },
      { wordId: 'happy', ex: 'Everyone is happy at the party.' },
    ],
  },
];
