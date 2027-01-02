// The grammar topic pages: a short rule in the language of the page (3 to 5 lines with examples), the game, and a worksheet to
// print with its answers (scripts/build-worksheets.mjs grammarWorksheetHtml, from the game's own sentences).
//   en  /grammar/<topic>/     he  /he/english-grammar/<topic>/     es  /es/gramatica/<tema>/
// Look and head of the hub (scripts/hub/shell.mjs); printed, only the rule and the sheet are left. Every page names the other two
// (hreflang) and itself. The game pages say what the game is, these pages say the rule: different searches, linked both ways.
// src/__tests__/grammarItems.test.js holds the texts, the links and the answers.
import { mkdirSync, readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { grammarWorksheetHtml, GR_SHEET_CSS } from './build-worksheets.mjs';
import { hubPage, crumbs, breadcrumbLd, say } from './hub/shell.mjs';

const B = (s) => `<bdi dir="ltr" lang="en">${s}</bdi>`;   // English inside Hebrew
const I = (s) => `<i lang="en">${s}</i>`;                 // English inside Spanish / English

/** Are the Spanish pages on? The one switch is ES_PAGES in public/games/grammar-engine.js (false until 1 January 2027). */
export const GRAMMAR_ES = /^var ES_PAGES=true;/m.test(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../public/games/grammar-engine.js'), 'utf8'));

// the short forms of "be", under the rule of Am, is, are
const BE_SHORT = [["I'm", 'I am'], ["you're", 'you are'], ["he's", 'he is'], ["she's", 'she is'], ["it's", 'it is'], ["we're", 'we are'], ["they're", 'they are'], ["isn't", 'is not'], ["aren't", 'are not']];

export const GRAMMAR_TOPICS = [
  {
    id: 'prepositions', game: 'where-is-it', color: '#bfe0ff', pics: ['cat-in-box', 'ball-under-table', 'book-on-chair'], gameName: 'Where Is It?',
    slug: { en: 'prepositions', he: 'prepositions', es: 'preposiciones' },
    en: {
      name: 'Prepositions of place', h1: 'Prepositions of Place for Kids',
      title: 'Prepositions of Place for Kids: Rule, Game and Worksheet | Children Do English',
      description: 'Prepositions of place for kids (in, on, under, next to, behind, between): a short rule with examples, a free game and a printable worksheet with answers.',
      rule: [
        `A preposition of place says <b>where</b> something is. It comes before the noun: ${I('The cat is <b>under</b> the table.')}`,
        `${I('between')} goes with two things: ${I('The ball is between the chair and the table.')}`,
        `Say ${I('the')} before the place: ${I('on <b>the</b> bed, in <b>the</b> box')}.`,
      ],
      gloss: [['in', 'inside'], ['on', 'on top of'], ['under', 'below'], ['next to', 'beside'], ['behind', 'at the back of'], ['between', 'in the middle of two things']],
    },
    he: {
      name: 'מילות יחס באנגלית', h1: 'מילות יחס באנגלית: איפה זה נמצא?',
      title: 'מילות יחס באנגלית לכיתות ג׳–ו׳: כלל, משחק ודף עבודה | Children Do English',
      description: 'מילות יחס של מקום באנגלית (in, on, under, next to, behind, between) לכיתות ג׳–ו׳: כלל קצר בעברית, משחק חינמי ודף עבודה להדפסה עם פתרונות.',
      rule: [
        `מילת יחס של מקום אומרת <b>איפה</b> משהו נמצא. היא באה לפני שם העצם: ${B('The cat is <b>under</b> the table.')}`,
        `ב-${B('between')} משתמשים כשמשהו נמצא בין שני דברים: ${B('The ball is between the chair and the table.')}`,
        `באנגלית אומרים ${B('the')} לפני המקום: ${B('on <b>the</b> bed, in <b>the</b> box')}.`,
      ],
      gloss: [['in', 'בתוך'], ['on', 'על'], ['under', 'מתחת ל-'], ['next to', 'ליד'], ['behind', 'מאחורי'], ['between', 'בין']],
    },
    es: {
      name: 'Preposiciones de lugar', h1: 'Preposiciones de lugar en inglés',
      title: 'Preposiciones de lugar en inglés para primaria: regla, juego y ficha | Children Do English',
      description: 'Preposiciones de lugar en inglés (in, on, under, next to, behind, between) para niños de primaria: una regla corta en español, un juego gratis y una ficha para imprimir con soluciones.',
      rule: [
        `Una preposición de lugar dice <b>dónde</b> está algo. Va antes del sustantivo: ${I('The cat is <b>under</b> the table.')} (El gato está debajo de la mesa.)`,
        `${I('between')} va con dos cosas: ${I('The ball is between the chair and the table.')}`,
        `Ojo: en español «en» sirve para las dos, pero en inglés no: ${I('in the box')} (dentro), ${I('on the table')} (encima).`,
      ],
      gloss: [['in', 'dentro de'], ['on', 'encima de'], ['under', 'debajo de'], ['next to', 'al lado de'], ['behind', 'detrás de'], ['between', 'entre']],
    },
  },
  {
    id: 'pronouns', game: 'pronoun-swap', color: '#b9ecdf', pics: ['tom', 'anna', 'kite'], gameName: 'Pronoun Swap',
    slug: { en: 'pronouns', he: 'pronouns', es: 'pronombres' },
    en: {
      name: 'Pronouns', h1: 'Subject and Object Pronouns for Kids',
      title: 'Pronouns for Kids: He, She, It, They (Rule, Game, Worksheet) | Children Do English',
      description: 'Subject and object pronouns for kids: he, she, it, we, they and him, her, us, them. A short rule with examples, a free game and a printable worksheet with answers.',
      rule: [
        `A pronoun takes the place of a name, so we don't say it again: ${I('Tom is funny. → <b>He</b> is funny.')}`,
        `Before the verb (who does it): ${I('I, you, he, she, it, we, they')}`,
        `After the verb: ${I('me, you, him, her, it, us, them')}: ${I('I see Tom. → I see <b>him</b>.')}`,
        `For things: ${I('it')} (one) and ${I('they / them')} (more than one): ${I('The car is new. → <b>It</b> is new.')}`,
      ],
    },
    he: {
      name: 'כינויי גוף באנגלית', h1: 'כינויי גוף באנגלית',
      title: 'כינויי גוף באנגלית לכיתות ג׳–ו׳: כלל, משחק ודף עבודה | Children Do English',
      description: 'כינויי גוף באנגלית (he, she, it, they ו-him, her, them) לכיתות ג׳–ו׳: כלל קצר בעברית, משחק חינמי ודף עבודה להדפסה עם פתרונות.',
      rule: [
        `כינוי גוף בא במקום שם עצם, כדי לא לחזור עליו: ${B('Tom is funny. → <b>He</b> is funny.')}`,
        `לפני הפועל (מי עושה): ${B('I, you, he, she, it, we, they')}`,
        `אחרי הפועל: ${B('me, you, him, her, it, us, them')} — ${B('I see Tom. → I see <b>him</b>.')}`,
        `לחפצים: ${B('it')} (אחד) ו-${B('they / them')} (כמה): ${B('The car is new. → <b>It</b> is new.')}`,
      ],
    },
    es: {
      name: 'Pronombres personales', h1: 'Pronombres personales en inglés',
      title: 'Pronombres en inglés para primaria: he, she, it, they (regla, juego y ficha) | Children Do English',
      description: 'Pronombres personales en inglés para niños de primaria: he, she, it, they y him, her, them. Una regla corta en español, un juego gratis y una ficha para imprimir con soluciones.',
      rule: [
        `Un pronombre reemplaza un nombre para no repetirlo: ${I('Tom is funny. → <b>He</b> is funny.')}`,
        `Antes del verbo (quién hace la acción): ${I('I, you, he, she, it, we, they')}`,
        `Después del verbo: ${I('me, you, him, her, it, us, them')}: ${I('I see Tom. → I see <b>him</b>.')}`,
        `En inglés el sujeto casi siempre se dice: ${I('<b>He</b> is funny')}, nunca solo ${I('is funny')}.`,
        `Para las cosas: ${I('it')} (una) y ${I('they / them')} (más de una): ${I('The car is new. → <b>It</b> is new.')}`,
      ],
    },
  },
  {
    id: 'past-simple', game: 'yesterday-i', color: '#ffb8a6', pics: ['play', 'paint', 'plant'], gameName: 'Yesterday I',
    slug: { en: 'past-simple', he: 'past-simple', es: 'pasado-simple' },
    en: {
      name: 'Past simple', h1: 'Past Simple for Kids: -ed, was and were',
      title: 'Past Simple for Kids: -ed, Was and Were (Rule, Game, Worksheet) | Children Do English',
      description: 'The past simple for kids: regular verbs with -ed, spelling changes, and was / were. A short rule with examples, a free game and a printable worksheet with answers.',
      rule: [
        `The past simple tells about something that is finished: ${I('Yesterday I <b>played</b> football.')}`,
        `Most verbs add ${I('-ed')}: ${I('play → played, walk → walked')}. Some change their spelling: ${I('dance → danced, stop → stopped, cry → cried')}.`,
        `The verb ${I('be')}: ${I('I / he / she / it → <b>was</b>')}; ${I('you / we / they → <b>were</b>')}.`,
        `Words that tell you it is the past: ${I('yesterday, last week, two days ago')}.`,
      ],
    },
    he: {
      name: 'זמן עבר באנגלית', h1: `זמן עבר באנגלית (${B('Past Simple')})`,
      title: 'זמן עבר באנגלית (Past Simple) לכיתות ג׳–ו׳: כלל, משחק ודף עבודה | Children Do English',
      description: 'זמן עבר באנגלית (Past Simple) לכיתות ג׳–ו׳: פעלים עם ed, שינויי כתיב, was ו-were. כלל קצר בעברית, משחק חינמי ודף עבודה להדפסה עם פתרונות.',
      rule: [
        `${B('Past Simple')} מספר על משהו שקרה ונגמר: ${B('Yesterday I <b>played</b> football.')}`,
        `לרוב הפעלים מוסיפים ${B('-ed')}: ${B('play → played, walk → walked')}. יש פעלים שהכתיב שלהם משתנה: ${B('dance → danced, stop → stopped, cry → cried')}.`,
        `הפועל ${B('be')}: ${B('I / he / she / it → <b>was</b>')}; ${B('you / we / they → <b>were</b>')}.`,
        `מילים שמסמנות עבר: ${B('yesterday, last week, two days ago')}.`,
      ],
    },
    es: {
      name: 'Pasado simple', h1: 'Pasado simple en inglés',
      title: 'Pasado simple en inglés para primaria: regla, juego y ficha | Children Do English',
      description: 'El pasado simple en inglés para niños de primaria: verbos con -ed, cambios de ortografía y was / were. Una regla corta en español, un juego gratis y una ficha para imprimir con soluciones.',
      rule: [
        `El pasado simple cuenta algo que ya terminó: ${I('Yesterday I <b>played</b> football.')} (Ayer jugué al fútbol.)`,
        `Casi todos los verbos añaden ${I('-ed')}: ${I('play → played, walk → walked')}. Algunos cambian la ortografía: ${I('dance → danced, stop → stopped, cry → cried')}.`,
        `El verbo ${I('be')}: ${I('I / he / she / it → <b>was</b>')}; ${I('you / we / they → <b>were</b>')}.`,
        `Palabras que indican pasado: ${I('yesterday, last week, two days ago')}.`,
      ],
    },
  },
  {
    // grades 4-5: the first items of the Ministry's grade 4 grammar list. Its own grade label (the three topics above: grades 3-6).
    id: 'am-is-are', game: 'am-is-are', color: '#ffe08a', pics: ['school', 'cats', 'beach'], gameName: 'Am, Is or Are?',
    slug: { en: 'am-is-are', he: 'am-is-are', es: 'am-is-are' },
    en: {
      name: 'Am, is, are', h1: 'Am, Is, Are for Kids: the Verb "Be"', grade: 'Ages 9–11',
      title: 'Am, Is, Are for Kids: Rule, Game and Worksheet | Children Do English',
      description: 'Am, is, are for kids: the rule in four short lines (I am, she is, they are), a free game and a printable worksheet with answers.',
      rule: [
        `English needs a verb in every sentence. When there is no other verb, use ${I('am')}, ${I('is')} or ${I('are')}: ${I('I <b>am</b> ten.')}`,
        `${I('I')} → ${I('am')}. One person or one thing (${I('he, she, it, Tom, my dog')}) → ${I('is')}: ${I('She <b>is</b> my friend.')}`,
        `${I('You, we, they')} and more than one → ${I('are')}: ${I('The kids <b>are</b> in the park. Tom and I <b>are</b> friends.')}`,
        `In a question the verb comes first: ${I('<b>Is</b> she your friend?')} To say no, add ${I('not')}: ${I('She <b>is not</b> (isn\'t) here.')} Short answers: ${I('Yes, she is. No, she isn\'t.')}`,
      ],
      gloss: BE_SHORT,
    },
    he: {
      name: 'am, is, are', h1: `${B('am, is, are')}: הכלל, משחק ודף עבודה`, grade: 'לכיתות ד׳–ה׳', homeLine: 'דקדוק לכיתות ד׳–ה׳: משחק ודף עבודה',
      title: 'am, is, are לכיתות ד׳–ה׳: הכלל, תרגול ודף עבודה להדפסה | Children Do English',
      description: 'תרגול am, is, are באנגלית לכיתות ד׳–ה׳: הכלל בארבע שורות קצרות בעברית, משחק חינמי ודף עבודה להדפסה עם פתרונות.',
      rule: [
        `בעברית אומרים "אני בכיתה ד׳". באנגלית חייבים להוסיף ${B('am')}, ${B('is')} או ${B('are')}: ${B('I <b>am</b> in fourth grade.')}`,
        `עם ${B('I')} אומרים ${B('am')}. על מישהו אחד או על דבר אחד (${B('he, she, it, Tom, my dog')}) אומרים ${B('is')}: ${B('She <b>is</b> my friend.')}`,
        `עם ${B('you, we, they')} ועל כמה אנשים או כמה דברים אומרים ${B('are')}: ${B('The kids <b>are</b> in the park. Tom and I <b>are</b> friends.')}`,
        `בשאלה המילה הזאת עוברת להתחלה: ${B('<b>Is</b> she your friend?')} בשלילה מוסיפים ${B('not')}: ${B('She <b>is not</b> (isn\'t) here.')} תשובות קצרות: ${B('Yes, she is. No, she isn\'t.')}`,
      ],
      gloss: BE_SHORT.map(([short, long]) => [short, B(long)]),
    },
    es: {
      name: 'Am, is, are', h1: 'Am, is, are: el verbo to be en inglés',
      title: 'Am, is, are en inglés para primaria: regla, juego y ficha | Children Do English',
      description: 'Am, is, are (el verbo to be) en inglés para niños de primaria: la regla en cuatro líneas, un juego gratis y una ficha para imprimir con soluciones.',
      rule: [
        `${I('am, is, are')} son «ser» y «estar» en presente, y también dicen la edad: ${I('I <b>am</b> ten.')} (Tengo diez años.)`,
        `${I('I')} → ${I('am')}. Una persona o una cosa (${I('he, she, it, Tom, my dog')}) → ${I('is')}: ${I('She <b>is</b> my friend.')}`,
        `${I('You, we, they')} y más de uno → ${I('are')}: ${I('The kids <b>are</b> in the park. Tom and I <b>are</b> friends.')}`,
        `En una pregunta el verbo va primero: ${I('<b>Is</b> she your friend?')} Para negar se añade ${I('not')}: ${I('She <b>is not</b> (isn\'t) here.')} Respuestas cortas: ${I('Yes, she is. No, she isn\'t.')}`,
      ],
      gloss: BE_SHORT,
    },
  },
  {
    id: 'have-has', game: 'have-or-has', color: '#e0ccff', pics: ['kite', 'dog', 'balloon'], gameName: 'Have or Has?',
    slug: { en: 'have-has', he: 'have-has', es: 'have-has' },
    en: {
      name: 'Have, has', h1: 'Have or Has? The Rule for Kids', grade: 'Ages 9–11',
      title: 'Have or Has for Kids: Rule, Game and Worksheet | Children Do English',
      description: 'Have or has for kids: the rule in four short lines (I have, she has), when it must be "is" and not "has", a free game and a printable worksheet with answers.',
      rule: [
        `${I('have')} and ${I('has')} say who owns something: ${I('I <b>have</b> a bike.')} Never ${I('I am have')}.`,
        `${I('I, you, we, they')} and more than one → ${I('have')}: ${I('My friends <b>have</b> a tree house.')}`,
        `${I('He, she, it')} and one person or one thing → ${I('has')}: ${I('Dana <b>has</b> a hamster.')}`,
        `${I('has')} or ${I('is')}? A thing somebody has: ${I('Dana <b>has</b> a hamster.')} What it is like or where it is: ${I('The hamster <b>is</b> small.')}`,
      ],
    },
    he: {
      name: 'have, has', h1: `${B('have')} או ${B('has')}? הכלל, משחק ודף עבודה`, grade: 'לכיתות ד׳–ה׳', homeLine: 'דקדוק לכיתות ד׳–ה׳: משחק ודף עבודה',
      title: 'have, has לכיתות ד׳–ה׳: הכלל, תרגול ודף עבודה להדפסה | Children Do English',
      description: 'תרגול have ו-has באנגלית לכיתות ד׳–ה׳: הכלל בארבע שורות קצרות בעברית (וגם מתי אומרים is), משחק חינמי ודף עבודה להדפסה עם פתרונות.',
      rule: [
        `בעברית אומרים "יש לי אופניים". באנגלית אומרים ${B('I <b>have</b> a bike.')} בלי ${B('am')} ובלי ${B('is')} לפני ${B('have')}.`,
        `עם ${B('I, you, we, they')} ועל כמה אנשים או כמה דברים אומרים ${B('have')}: ${B('My friends <b>have</b> a tree house.')}`,
        `עם ${B('he, she, it')} ועל מישהו אחד או על דבר אחד אומרים ${B('has')}: ${B('Dana <b>has</b> a hamster.')}`,
        `${B('has')} או ${B('is')}? כשיש למישהו משהו: ${B('Dana <b>has</b> a hamster.')} כשמספרים איך משהו נראה או איפה הוא נמצא: ${B('The hamster <b>is</b> small.')}`,
      ],
    },
    es: {
      name: 'Have, has', h1: 'Have o has: el verbo tener en inglés',
      title: 'Have o has en inglés para primaria: regla, juego y ficha | Children Do English',
      description: 'Have o has en inglés para niños de primaria: la regla en cuatro líneas (I have, she has), cuándo es «is» y no «has», un juego gratis y una ficha para imprimir con soluciones.',
      rule: [
        `${I('have')} y ${I('has')} son «tener»: ${I('I <b>have</b> a bike.')} (Tengo una bici.)`,
        `${I('I, you, we, they')} y más de uno → ${I('have')}: ${I('My friends <b>have</b> a tree house.')}`,
        `${I('He, she, it')} y una persona o una cosa → ${I('has')}: ${I('Dana <b>has</b> a hamster.')}`,
        `Cuidado: la edad y cómo está alguien van con ${I('am, is, are')}, no con ${I('have')}: ${I('Dana <b>is</b> nine.')} (Dana tiene nueve años.)`,
      ],
    },
  },
];

// the words of the page itself, per language
export const UI = {
  en: {
    dir: 'ltr', grade: 'Ages 8–12', ruleH: 'The rule', playH: 'Play the game', play: 'Play', playNote: 'Free, no sign-up. The sentences are read by a computer voice (text-to-speech).',
    wsH: 'Printable worksheet', wsNote: 'One A4 page, then the answer key on page 2.', print: 'Print the worksheet', more: 'More grammar topics',
    home: ['Home', '/'],
    sheet: { sheet: 'Worksheet', name: 'Name:', date: 'Date:', taskA: 'A. Circle the right word.', key: 'Answer key', keyA: 'A.', keyB: 'B.', wordBox: 'Words:' },
    taskB: { prep: 'B. Look at the picture and write the preposition.', swap: 'B. Write the pronoun for the underlined words.', 'yesterday-i': 'B. Write the verb in the past.', 'am-is-are': 'B. Write am, is or are. A question starts with a capital letter.', 'have-or-has': 'B. Write have, has, is or are.' },
    taskASwap: 'A. Circle the pronoun for the underlined words.',
  },
  he: {
    dir: 'rtl', grade: 'לכיתות ג׳–ו׳', ruleH: 'הכלל', playH: 'משחק', play: 'לשחק', playNote: 'חינם, בלי הרשמה. את המשפטים מקריא קול ממוחשב (TTS).',
    wsH: 'דף עבודה להדפסה', wsNote: `עמוד ${B('A4')} אחד, ובעמוד השני הפתרונות.`, print: 'להדפסת דף העבודה', more: 'עוד נושאים בדקדוק',
    home: ['דף הבית', '/he/'],
    sheet: { sheet: 'דף עבודה', name: 'שם:', date: 'תאריך:', taskA: 'א. הקיפו את המילה הנכונה.', key: 'פתרונות', keyA: 'א.', keyB: 'ב.', wordBox: 'מחסן מילים:' },
    taskB: { prep: 'ב. הסתכלו בתמונה וכתבו את מילת היחס.', swap: 'ב. כתבו כינוי גוף במקום המילים המסומנות בקו.', 'yesterday-i': 'ב. כתבו את הפועל בזמן עבר.', 'am-is-are': `ב. כתבו ${B('am, is')} או ${B('are')}. שאלה מתחילה באות גדולה.`, 'have-or-has': `ב. כתבו ${B('have, has, is')} או ${B('are')}.` },
    taskASwap: 'א. הקיפו את כינוי הגוף שמתאים למילים המסומנות בקו.',
  },
  es: {
    dir: 'ltr', grade: 'Primaria', ruleH: 'La regla', playH: 'Juega', play: 'Jugar', playNote: 'Gratis, sin registro. Las frases las lee una voz sintética (texto a voz).',
    wsH: 'Ficha para imprimir', wsNote: 'Una página A4 y, en la segunda, las soluciones.', print: 'Imprimir la ficha', more: 'Más temas de gramática',
    home: ['Inicio', '/es/'],
    sheet: { sheet: 'Ficha', name: 'Nombre:', date: 'Fecha:', taskA: 'A. Rodea con un círculo la palabra correcta.', key: 'Soluciones', keyA: 'A.', keyB: 'B.', wordBox: 'Palabras:' },
    taskB: { prep: 'B. Mira el dibujo y escribe la preposición.', swap: 'B. Escribe el pronombre en lugar de las palabras subrayadas.', 'yesterday-i': 'B. Escribe el verbo en pasado.', 'am-is-are': 'B. Escribe am, is o are. Una pregunta empieza con mayúscula.', 'have-or-has': 'B. Escribe have, has, is o are.' },
    taskASwap: 'A. Rodea con un círculo el pronombre de las palabras subrayadas.',
  },
};
export const grammarPath = (t, lang) => (lang === 'en' ? `/grammar/${t.slug.en}/` : lang === 'es' ? `/es/gramatica/${t.slug.es}/` : `/he/english-grammar/${t.slug.he}/`);
const langsOf = (es) => (es ? ['en', 'he', 'es'] : ['en', 'he']), bare = (s) => s.replace(/<[^>]+>/g, '');
/** The links to these pages from the other pages: [{ href, name (plain text), game, gameName, homeLine (its line on the Hebrew home page, when not the usual one) }]; none in Spanish while its pages are off */
export const grammarLinks = (lang, es = GRAMMAR_ES) => (langsOf(es).includes(lang) ? GRAMMAR_TOPICS : []).map((t) => ({ href: grammarPath(t, lang), name: bare(t[lang].name), game: t.game, gameName: t.gameName, homeLine: t[lang].homeLine }));

const CSS = `
.gtop{background:var(--c);border-radius:26px;padding:18px 20px;margin:14px 0 0;display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:16px;align-items:center}.gtop h2{margin:0 0 10px}.gtop p{margin:12px 0 0;font-size:16px}
.gbox{background:var(--card);border-radius:24px;padding:18px 20px;margin:14px 0 0}.gbox h2{margin:0 0 6px}.gbox ul{margin:0;padding-inline-start:22px}.gbox li{margin:0 0 8px}.gbox li b{font-weight:600}.gbox :is(i,bdi){font-style:normal;color:#2f2370}
.gloss{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:12px 0 0}.gloss div{display:flex;gap:8px;align-items:baseline;background:var(--bg);border-radius:12px;padding:5px 12px}.gloss dt{font:600 18px Fredoka,"Fredoka F","Trebuchet MS",sans-serif}.gloss dd{margin:0;color:var(--soft)}
[dir=rtl] main bdi{display:inline-block;max-width:100%;vertical-align:top}
.langs{margin:0}.gtop .btn svg{margin-inline-end:8px}
@media(max-width:620px){.gtop{grid-template-columns:minmax(0,1fr);padding:16px}.gtop .stk{order:-1;max-width:280px;margin:auto}.gbox{padding:16px 14px}}
@media print{body{background:#fff}.wrap{max-width:none;padding:0}.crumb,.lead,.langs,.gtop,.gprint,.more,h1,.mesh-legal,.skip{display:none!important}.gbox{padding:0 0 8px;margin:0;border-radius:0;border-bottom:1px solid #b9b2a0}.gbox h2{font-size:18px}.gbox li{margin-bottom:3px;font-size:14px}.gloss{display:none}}
${GR_SHEET_CSS}`;
const PLAY = '<svg aria-hidden="true" focusable="false" width="22" height="22"><use href="/icons.svg#i-play"/></svg>';

function page({ t, lang, langs, publicDir, escapeHtml }) {
  const L = t[lang], U = UI[lang], path = grammarPath(t, lang), he = lang === 'he';
  const idx = { en: '/games/', he: '/he/english-games/', es: '/es/primaria/#games-h' }[lang];
  const grade = L.grade || U.grade;   // a topic for other grades says so itself
  const T = { ...U.sheet, grade, sheet: `${U.sheet.sheet}: ${L.name}`, taskB: U.taskB[t.game] || U.taskB[t.game === 'where-is-it' ? 'prep' : 'swap'] };
  if (t.game === 'pronoun-swap') T.taskA = U.taskASwap;
  const ws = grammarWorksheetHtml({ publicDir, game: t.game, T, esc: escapeHtml });
  const tile = (x) => `<a class="t" href="${grammarPath(x, lang)}"><span class="p" style="padding:0;overflow:hidden"><img src="/games/${x.game}/img/${x.pics[0]}.webp" alt="" width="54" height="54" loading="lazy" decoding="async"></span><span><b>${x[lang].name}</b></span></a>`;
  const names = { en: 'English', he: 'עברית', es: 'Español' };
  return hubPage({
    lang, path, title: L.title, description: L.description, altPath: grammarPath(t, he ? 'en' : lang === 'es' ? 'en' : 'he'), css: CSS,
    alternates: [...langs.map((l) => [l, grammarPath(t, l)]), ['x-default', grammarPath(t, 'en')]],
    schemas: [breadcrumbLd([[U.home[0], U.home[1]], [say(lang, 'navGames'), idx.replace(/#.*/, '')], [bare(L.name), path]])],
    body: `${crumbs(lang, [[idx, say(lang, 'navGames')], [null, L.name]])}
<h1>${L.h1}</h1>
<p class="lead">${grade}</p>
<nav class="mini langs" aria-label="${langs.map((l) => names[l]).join(', ')}">${langs.filter((l) => l !== lang).map((l) => `<a href="${grammarPath(t, l)}" lang="${l}" hreflang="${l}">${names[l]}</a>`).join('')}</nav>
<section class="gbox rule" id="rule"><h2>${U.ruleH}</h2><ul>${L.rule.map((r) => `<li>${r}</li>`).join('')}</ul>${L.gloss ? `
<dl class="gloss">${L.gloss.map(([en, tr]) => `<div><dt dir="ltr" lang="en">${en}</dt><dd>${tr}</dd></div>`).join('')}</dl>` : ''}</section>
<section class="gtop play" style="--c:${t.color}"><div><h2>${U.playH}</h2><a class="btn" href="/games/${t.game}/${lang === 'en' ? '' : `?lang=${lang}`}">${PLAY}<span>${U.play}: <bdi dir="ltr" lang="en">${t.gameName}</bdi></span></a><p>${U.playNote}</p></div><div class="stk" aria-hidden="true">${t.pics.map((p) => `<img src="/games/${t.game}/img/${p}.webp" alt="" width="150" height="150" decoding="async">`).join('')}</div></section>
<div class="gprint" id="worksheet"><h2>${U.wsH}</h2><p>${U.wsNote}</p><button class="btn" type="button" data-print>${U.print}</button></div>
${ws.html}
<section class="more"><h2>${U.more}</h2><div class="topics" style="margin-top:12px">${GRAMMAR_TOPICS.filter((x) => x !== t).map(tile).join('')}</div></section>
<script defer src="/print-btn.js"></script>`,
  });
}

export function buildGrammarPages({ distDir, publicDir, writePage, escapeHtml, es = GRAMMAR_ES }) {
  const langs = langsOf(es);
  for (const t of GRAMMAR_TOPICS) for (const lang of langs) {
    const dir = join(distDir, grammarPath(t, lang));
    mkdirSync(dir, { recursive: true });
    writePage(join(dir, 'index.html'), page({ t, lang, langs, publicDir, escapeHtml }));
  }
  return GRAMMAR_TOPICS.length * langs.length;
}
