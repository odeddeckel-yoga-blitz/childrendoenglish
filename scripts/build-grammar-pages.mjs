// Grammar pilot topic pages (plan briefs/grammar-learners-pilot-2026-11-17.md; owner build go 11-18, ships after 11-28):
// one page per topic and language = a short rule (3–5 lines with examples, in the page language), the game, and a
// printable worksheet with an answer key (scripts/build-worksheets.mjs grammarWorksheetHtml, from the game's own
// gated item bank).
//   es  /es/gramatica/<tema>/            (Spanish-speaking kids, "primaria")
//   he  /he/english-grammar/<topic>/     (like /he/english-words/<topic>/; grade label כיתות ד׳–ו׳)
//   en  /grammar/<topic>/                (lean: rule, game, worksheet; kill rule in the plan)
// Self canonical + hreflang en / he / es / x-default on every page.
//
// Wave 1 (prepositions, pronouns, past simple) ships with GRAMMAR_HOLD = false (owner OK 11-21). Added after it: am / is /
// are (is-are-can) and the Hebrew list page /he/english-grammar/ (A2814, owner 12-23). what-are-they-doing stays on
// hold/grammar-pilot-1118. While GRAMMAR_HOLD is true the pages and games are
// HELD: built with noindex (generate-sitemap.js skips noindex pages) and linked from NO other page —
// only the topic pages link to each other and to their games, which are noindex too (public/games/<game>/index.html,
// "GRAMMAR_HOLD" comment) and in no registry (src/data/arcadeGames.js), so /games/ and the home spotlight don't change.
// src/__tests__/grammarItems.test.js holds all of that. To ship: set GRAMMAR_HOLD = false, drop the games' noindex
// line, add the games to arcadeGames.js + the /games/ hub cards, and link the topic pages from /he/, /es/ and /games/.
import { mkdirSync } from 'fs';
import { join } from 'path';
import { grammarWorksheetHtml, GR_SHEET_CSS } from './build-worksheets.mjs';

export const GRAMMAR_HOLD = false;

const B = (s) => `<bdi dir="ltr" lang="en">${s}</bdi>`;   // English inside Hebrew
const I = (s) => `<i lang="en">${s}</i>`;                 // English inside Spanish / English

export const GRAMMAR_TOPICS = [
  {
    id: 'prepositions', game: 'where-is-it', gameName: 'Where Is It?',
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
      title: 'מילות יחס באנגלית לכיתות ד׳–ו׳: כלל, משחק ודף עבודה | Children Do English',
      description: 'מילות יחס של מקום באנגלית (in, on, under, next to, behind, between) לכיתות ד׳–ו׳: כלל קצר בעברית, משחק חינמי ודף עבודה להדפסה עם פתרונות.',
      rule: [
        `מילת יחס אומרת <b>איפה</b> משהו נמצא. היא באה לפני שם העצם: ${B('The cat is <b>under</b> the table.')}`,
        `${B('between')} בא עם שני דברים: ${B('The ball is between the chair and the table.')}`,
        `באנגלית אומרים ${B('the')} לפני המקום: ${B('on <b>the</b> bed, in <b>the</b> box')}.`,
      ],
      gloss: [['in', 'בתוך'], ['on', 'על'], ['under', 'מתחת ל־'], ['next to', 'ליד'], ['behind', 'מאחורי'], ['between', 'בין']],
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
    id: 'pronouns', game: 'pronoun-swap', gameName: 'Pronoun Swap',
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
      title: 'כינויי גוף באנגלית לכיתות ד׳–ו׳: כלל, משחק ודף עבודה | Children Do English',
      description: 'כינויי גוף באנגלית (he, she, it, they ו־him, her, them) לכיתות ד׳–ו׳: כלל קצר בעברית, משחק חינמי ודף עבודה להדפסה עם פתרונות.',
      rule: [
        `כינוי גוף בא במקום שם, כדי לא לחזור עליו: ${B('Tom is funny. → <b>He</b> is funny.')}`,
        `לפני הפועל (מי עושה): ${B('I, you, he, she, it, we, they')}`,
        `אחרי הפועל: ${B('me, you, him, her, it, us, them')} — ${B('I see Tom. → I see <b>him</b>.')}`,
        `לחפצים: ${B('it')} (אחד) ו־${B('they / them')} (כמה): ${B('The car is new. → <b>It</b> is new.')}`,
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
    id: 'past-simple', game: 'yesterday-i', gameName: 'Yesterday I…',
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
      title: 'זמן עבר באנגלית (Past Simple) לכיתות ד׳–ו׳: כלל, משחק ודף עבודה | Children Do English',
      description: 'זמן עבר באנגלית (Past Simple) לכיתות ד׳–ו׳: פעלים עם ed, שינויי כתיב, was ו־were. כלל קצר בעברית, משחק חינמי ודף עבודה להדפסה עם פתרונות.',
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
    id: 'to-be', game: 'is-are-can', gameName: 'Is, Are, Can',
    slug: { en: 'am-is-are', he: 'to-be', es: 'verbo-to-be' },
    en: {
      name: 'Am, is, are', h1: 'Am, Is, Are, There Is / There Are and Can',
      title: 'Am, Is, Are for Kids: There Is, There Are, Can (Rule, Game, Worksheet) | Children Do English',
      description: 'The verb to be for kids: am, is, are, plus there is / there are and can / can\'t. A short rule with examples, a free game and a printable worksheet with answers.',
      rule: [
        `${I('I <b>am</b> · he / she / it <b>is</b> · you / we / they <b>are</b>')}: ${I('I am ten. The cats are black.')}`,
        `${I('There is')} for one thing, ${I('there are')} for more: ${I('There is a cat. There are three dogs.')}`,
        `${I('can')} says someone is able to do something, ${I("can't")} says they are not. The verb after it does not change: ${I("A bird can sing. A cat can't fly.")}`,
      ],
    },
    he: {
      name: `הפועל ${B('to be')} באנגלית`, h1: `הפועל ${B('to be')} באנגלית: ${B('am, is, are')}`,
      title: 'הפועל to be באנגלית: am, is, are – כלל, משחק ודף עבודה | Children Do English',
      description: 'הפועל to be באנגלית לכיתות ד׳–ו׳: am, is, are, וגם there is / there are ו־can. כלל קצר בעברית, משחק חינמי ודף עבודה להדפסה עם פתרונות.',
      rule: [
        `${B('I <b>am</b> · he / she / it <b>is</b> · you / we / they <b>are</b>')}: ${B('I am ten. The cats are black.')}`,
        `בעברית אומרים "אני בבית" בלי פועל, ובאנגלית חייבים אותו: ${B('I <b>am</b> at home.')}`,
        `${B('there is')} = יש (דבר אחד), ${B('there are')} = יש (כמה): ${B('There is a cat. There are three dogs.')}`,
        `${B('can')} אומר שאפשר, ${B("can't")} אומר שאי אפשר. הפועל שאחריו לא משתנה: ${B("A bird can sing. A cat can't fly.")}`,
      ],
    },
    es: {
      name: 'El verbo to be', h1: `El verbo ${I('to be')}, ${I('there is / there are')} y ${I('can')}`,
      title: 'Verbo to be en inglés para primaria: am, is, are, there is y can | Children Do English',
      description: 'El verbo to be en inglés para niños de primaria: am, is, are, there is / there are y can / can\'t. Una regla corta en español, un juego gratis y una ficha para imprimir con soluciones.',
      rule: [
        `${I('I <b>am</b> · he / she / it <b>is</b> · you / we / they <b>are</b>')}: ${I('I am ten. The cats are black.')}`,
        `${I('there is')} = hay (una cosa), ${I('there are')} = hay (varias): ${I('There is a cat. There are three dogs.')}`,
        `En español «hay» sirve para todo; en inglés depende de si es una cosa o varias.`,
        `${I('can')} = puede(n), ${I("can't")} = no puede(n). El verbo de después no cambia: ${I("A bird can sing. A cat can't fly.")}`,
      ],
    },
  },
];

// page chrome per language
export const UI = {
  en: {
    dir: 'ltr', grade: 'Ages 8–12', ruleH: 'The rule', playH: 'Play the game', play: 'Play', playNote: 'Free, no sign-up. The sentences are read by a computer voice (text-to-speech).',
    wsH: 'Printable worksheet', wsNote: 'One A4 page, then the answer key on page 2.', print: 'Print the worksheet', more: 'More grammar topics',
    home: ['Home', '/'],
    sheet: { sheet: 'Worksheet', name: 'Name:', date: 'Date:', taskA: 'A. Circle the right word.', key: 'Answer key', keyA: 'A.', keyB: 'B.', wordBox: 'Words:' },
    taskB: { prep: 'B. Look at the picture and write the preposition.', swap: 'B. Write the pronoun for the underlined words.', 'yesterday-i': 'B. Write the verb in the past.', 'is-are-can': 'B. Write am, is or are.' },
    taskASwap: 'A. Circle the pronoun for the underlined words.',
  },
  he: {
    dir: 'rtl', grade: 'לכיתות ד׳–ו׳', ruleH: 'הכלל', playH: 'משחק', play: 'לשחק', playNote: 'חינם, בלי הרשמה. את המשפטים מקריא קול ממוחשב (TTS).',
    wsH: 'דף עבודה להדפסה', wsNote: `עמוד ${B('A4')} אחד, ובעמוד השני הפתרונות.`, print: 'להדפסת דף העבודה', more: 'עוד נושאים בדקדוק',
    home: ['דף הבית', '/he/'],
    sheet: { sheet: 'דף עבודה', name: 'שם:', date: 'תאריך:', taskA: 'א. הקיפו את המילה הנכונה.', key: 'פתרונות', keyA: 'א.', keyB: 'ב.', wordBox: 'מילים:' },
    taskB: { prep: 'ב. הסתכלו בתמונה וכתבו את מילת היחס.', swap: 'ב. כתבו כינוי גוף במקום המילים המסומנות בקו.', 'yesterday-i': 'ב. כתבו את הפועל בזמן עבר.', 'is-are-can': `ב. כתבו ${B('am')}, ${B('is')} או ${B('are')}.` },
    taskASwap: 'א. הקיפו את כינוי הגוף שמתאים למילים המסומנות בקו.',
  },
  es: {
    dir: 'ltr', grade: 'Primaria', ruleH: 'La regla', playH: 'Juega', play: 'Jugar', playNote: 'Gratis, sin registro. Las frases las lee una voz sintética (texto a voz).',
    wsH: 'Ficha para imprimir', wsNote: 'Una página A4 y, en la segunda, las soluciones.', print: 'Imprimir la ficha', more: 'Más temas de gramática',
    home: ['Inicio', '/es/'],
    sheet: { sheet: 'Ficha', name: 'Nombre:', date: 'Fecha:', taskA: 'A. Rodea con un círculo la palabra correcta.', key: 'Soluciones', keyA: 'A.', keyB: 'B.', wordBox: 'Palabras:' },
    taskB: { prep: 'B. Mira el dibujo y escribe la preposición.', swap: 'B. Escribe el pronombre en lugar de las palabras subrayadas.', 'yesterday-i': 'B. Escribe el verbo en pasado.', 'is-are-can': 'B. Escribe am, is o are.' },
    taskASwap: 'A. Rodea con un círculo el pronombre de las palabras subrayadas.',
  },
};
export const grammarPath = (t, lang) => (lang === 'en' ? `/grammar/${t.slug.en}/` : lang === 'es' ? `/es/gramatica/${t.slug.es}/` : `/he/english-grammar/${t.slug.he}/`);
// The Hebrew list page of all topics (Hebrew only): easiest first; a topic missing here fails the tests.
export const GRAMMAR_HUB_PATH = '/he/english-grammar/';
export const GRAMMAR_HUB_HE = {
  title: 'דקדוק באנגלית לכיתות ד׳–ו׳: כללים, משחקים ודפי עבודה | Children Do English',
  description: 'דקדוק באנגלית לילדים, בעברית פשוטה: am, is, are, כינויי גוף, מילות יחס וזמן עבר. בכל נושא כלל קצר, משחק חינמי ודף עבודה להדפסה עם פתרונות.',
  name: 'דקדוק באנגלית', h1: 'דקדוק באנגלית לילדים',
  intro: 'בכל נושא יש כלל קצר בעברית, משחק ודף עבודה להדפסה עם פתרונות.',
  start: 'לא יודעים מאיפה להתחיל? מתחילים בנושא הראשון וממשיכים לפי הסדר.',
  rule: 'לכלל ולדף העבודה', play: 'למשחק', card: 'כל הנושאים: כללים, משחקים ודפי עבודה',
  topics: [
    ['to-be', `מתי אומרים ${B('am')}, מתי ${B('is')} ומתי ${B('are')}, ומה ההבדל בין ${B('there is')} ל־${B('there are')}.`, 'I <b>am</b> ten. The cats <b>are</b> black.'],
    ['pronouns', 'איך אומרים הוא, היא והם, ואיך אומרים אותו, אותה ואותם.', 'I see Tom. → I see <b>him</b>.'],
    ['prepositions', 'איך אומרים איפה משהו נמצא: בתוך, על, מתחת, ליד, מאחורי ובין.', 'The cat is <b>under</b> the table.'],
    ['past-simple', `איך מספרים על מה שקרה אתמול: פעלים עם ${B('-ed')}, וגם ${B('was')} ו־${B('were')}.`, 'Yesterday I <b>played</b> football.'],
  ],
};
// The doors into the pilot from other pages (/he/, /es/, /es/primaria/, /games/): [{href, name (plain text), game, gameName}]
export const grammarLinks = (lang) => GRAMMAR_TOPICS.map((t) => ({ href: grammarPath(t, lang), name: t[lang].name.replace(/<[^>]+>/g, ''), game: t.game, gameName: t.gameName }));
export const grammarPaths = () => GRAMMAR_TOPICS.flatMap((t) => ['en', 'he', 'es'].map((l) => grammarPath(t, l)));

const CSS = `
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; background: #eff6ff; color: #1e293b; line-height: 1.6; }
    .hero { background: #1d4ed8; color: #fff; padding: 1.6rem 1rem 1.4rem; text-align: center; }
    .hero h1 { font-size: 1.6rem; line-height: 1.3; margin: 0.3rem 0; }
    .hero .grade { display: inline-block; background: #fff; color: #1e40af; font-weight: 800; font-size: 0.85rem; border-radius: 999px; padding: 0.1rem 0.75rem; }
    .breadcrumb { padding: 0.4rem 1rem; font-size: 0.85rem; color: #4b5a6e; max-width: 860px; margin: 0 auto; }
    .breadcrumb a { color: #1d4ed8; text-decoration: underline; }
    .container { max-width: 860px; margin: 0 auto; padding: 0 1rem 2rem; }
    .box { background: #fff; border-radius: 0.75rem; padding: 1.1rem 1.25rem; box-shadow: 0 1px 3px rgba(0,0,0,0.08); margin-bottom: 1.1rem; }
    .box h2 { font-size: 1.2rem; margin-bottom: 0.4rem; color: #1e3a8a; }
    .rule ul { padding-inline-start: 1.25rem; } .rule li { margin-bottom: 0.35rem; }
    .rule i, .rule bdi { font-style: normal; color: #0f4c81; }
    .gloss { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 0.4rem; margin-top: 0.6rem; }
    .gloss div { display: flex; gap: 0.5rem; align-items: baseline; background: #eff6ff; border-radius: 0.5rem; padding: 0.3rem 0.6rem; }
    .gloss dt { font-weight: 800; color: #0f4c81; } .gloss dd { color: #334155; }
    .play-btn { display: inline-flex; align-items: center; gap: 0.4rem; background: #0f766e; color: #fff; font-weight: 800; font-size: 1.1rem; text-decoration: none; padding: 0.7rem 1.4rem; border-radius: 999px; min-height: 44px; }
    .note { font-size: 0.85rem; color: #475569; margin-top: 0.5rem; }
    .print-btn { display: inline-block; background: #2563eb; color: #fff; padding: 0.7rem 1.5rem; border-radius: 0.5rem; font-weight: 700; font-size: 1rem; cursor: pointer; border: 0; min-height: 44px; margin: 0.4rem 0; }
    .gt-ex { margin: 0.3rem 0 0.7rem; color: #0f4c81; text-align: start; }
    .gt-go { display: flex; flex-wrap: wrap; gap: 0.6rem; align-items: center; } .gt-go a:not(.play-btn) { color: #1d4ed8; font-weight: 700; padding: 0.6rem 0.2rem; min-height: 44px; }
    .topics a { color: #1d4ed8; font-weight: 600; margin-inline-end: 1rem; }
    footer { text-align: center; font-size: 0.85rem; color: #5b6779; padding: 1.5rem 1rem; }
    footer a { color: #5b6779; }
    [dir="rtl"] .rule ul { padding-inline-start: 1.25rem; }
    @media print {
      body { background: #fff; }
      .hero, .breadcrumb, .play, .ws-intro, .topics-box, footer, .crawl-mesh, .no-print { display: none !important; }
      .container { max-width: none; padding: 0; }
      .rule { box-shadow: none; padding: 0 0 0.6rem; border-bottom: 1px solid #cbd5e1; margin-bottom: 0.8rem; }
      .rule h2 { font-size: 1rem; }
    }
${GR_SHEET_CSS}`;

function pageHtml({ SITE, t, lang, publicDir, escapeHtml }) {
  const L = t[lang], U = UI[lang], path = grammarPath(t, lang), url = SITE + path;
  const gameHref = `/games/${t.game}/${lang === 'en' ? '' : `?lang=${lang}`}`;
  const T = { ...U.sheet, grade: U.grade, sheet: `${U.sheet.sheet}: ${L.name}`, taskB: U.taskB[t.game] || U.taskB[t.game === 'where-is-it' ? 'prep' : 'swap'] };
  if (t.game === 'pronoun-swap') T.taskA = U.taskASwap;
  const ws = grammarWorksheetHtml({ publicDir, game: t.game, T, esc: escapeHtml, lang });
  const alt = ['en', 'he', 'es'].map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}${grammarPath(t, l)}">`).join('\n  ');
  const hub = lang === 'he' ? [GRAMMAR_HUB_HE.name, GRAMMAR_HUB_PATH] : null;
  const crumbs = [[U.home[0], SITE + U.home[1]], ...(hub ? [[hub[0], SITE + hub[1]]] : []), [L.name.replace(/<[^>]+>/g, ''), url]];
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) };
  const others = GRAMMAR_TOPICS.filter((x) => x !== t).map((x) => `<a href="${grammarPath(x, lang)}">${x[lang].name}</a>`).join(' ');
  const plainTitle = L.title, desc = L.description;
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${U.dir}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(plainTitle)}</title>
  <meta name="description" content="${escapeHtml(desc)}">
${GRAMMAR_HOLD ? '  <meta name="robots" content="noindex">\n' : ''}  <link rel="canonical" href="${url}">
  ${alt}
  <link rel="alternate" hreflang="x-default" href="${SITE}${grammarPath(t, 'en')}">
  <link rel="icon" type="image/png" href="/favicon.png">
  <meta property="og:title" content="${escapeHtml(plainTitle.replace(/ \| Children Do English$/, ''))}">
  <meta property="og:description" content="${escapeHtml(desc)}">
  <meta property="og:url" content="${url}"><meta property="og:type" content="article">
  <meta property="og:image" content="${SITE}/og-image.png">
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
  <style>${CSS}</style>
</head>
<body>
  <header class="hero"><span class="grade">${U.grade}</span><h1>${L.h1}</h1></header>
  <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${U.home[1]}">${U.home[0]}</a>${hub ? ` › <a href="${hub[1]}">${hub[0]}</a>` : ''} › ${L.name}</nav>
  <main class="container">
    <section class="box rule" id="rule"><h2>${U.ruleH}</h2><ul>${L.rule.map((r) => `<li>${r}</li>`).join('')}</ul>${L.gloss ? `
      <dl class="gloss">${L.gloss.map(([en, tr]) => `<div><dt dir="ltr" lang="en">${en}</dt><dd>${tr}</dd></div>`).join('')}</dl>` : ''}</section>
    <section class="box play"><h2>${U.playH}</h2><a class="play-btn" href="${gameHref}"><svg class="ic" aria-hidden="true" focusable="false" style="width:1.15em;height:1.15em;vertical-align:-.2em;flex:none"><use href="/icons.svg#i-play"/></svg> ${U.play}: <bdi dir="ltr" lang="en">${t.gameName}</bdi></a><p class="note">${U.playNote}</p></section>
    <section class="box ws-intro"><h2>${U.wsH}</h2><p>${U.wsNote}</p><button class="print-btn" type="button" data-print>${U.print}</button></section>
    ${ws.html}
    <section class="box topics-box"><h2>${U.more}</h2><p class="topics">${others}</p></section>
  </main>
  <footer><a href="${U.home[1]}">Children Do English</a> &middot; <a href="/privacy">Privacy</a></footer>
  <script defer src="/print-btn.js"></script>
</body>
</html>
`;
}

function hubHtml({ SITE, escapeHtml }) {
  const H = GRAMMAR_HUB_HE, U = UI.he, url = SITE + GRAMMAR_HUB_PATH;
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [[U.home[0], SITE + U.home[1]], [H.name, url]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) };
  const cards = H.topics.map(([id, what, ex], i) => { const t = GRAMMAR_TOPICS.find((x) => x.id === id);
    return `
    <section class="box" id="${id}"><h2>${i + 1}. ${t.he.name}</h2><p>${what}</p><p class="gt-ex">${B(ex)}</p>
      <p class="gt-go"><a class="play-btn" href="/games/${t.game}/?lang=he">${H.play}</a><a href="${grammarPath(t, 'he')}">${H.rule}</a></p></section>`; }).join('');
  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(H.title)}</title>
  <meta name="description" content="${escapeHtml(H.description)}">
${GRAMMAR_HOLD ? '  <meta name="robots" content="noindex">\n' : ''}  <link rel="canonical" href="${url}">
  <link rel="icon" type="image/png" href="/favicon.png">
  <meta property="og:title" content="${escapeHtml(H.title.replace(/ \| Children Do English$/, ''))}">
  <meta property="og:description" content="${escapeHtml(H.description)}">
  <meta property="og:url" content="${url}"><meta property="og:type" content="website">
  <meta property="og:image" content="${SITE}/og-image.png">
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
  <style>${CSS}</style>
</head>
<body>
  <header class="hero"><span class="grade">${U.grade}</span><h1>${H.h1}</h1></header>
  <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${U.home[1]}">${U.home[0]}</a> › ${H.name}</nav>
  <main class="container">
    <section class="box"><p>${H.intro}</p><p>${H.start}</p></section>${cards}
  </main>
  <footer><a href="${U.home[1]}">Children Do English</a> &middot; <a href="/privacy">Privacy</a></footer>
</body>
</html>
`;
}

export function buildGrammarPages({ SITE, distDir, publicDir, writePage, escapeHtml }) {
  let n = 0;
  for (const t of GRAMMAR_TOPICS) {
    for (const lang of ['en', 'he', 'es']) {
      const dir = join(distDir, grammarPath(t, lang));
      mkdirSync(dir, { recursive: true });
      writePage(join(dir, 'index.html'), pageHtml({ SITE, t, lang, publicDir, escapeHtml }));
      n++;
    }
  }
  mkdirSync(join(distDir, GRAMMAR_HUB_PATH), { recursive: true });
  writePage(join(distDir, GRAMMAR_HUB_PATH, 'index.html'), hubHtml({ SITE, escapeHtml }));
  return n + 1;
}
