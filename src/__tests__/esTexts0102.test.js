// Spanish texts, read beside the English (2027-01-02). Rules first (they hold for every later Spanish string), then the
// exact strings that were repaired. Machine-written Spanish: neutral Latin American, "tú".
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { t } from '../utils/i18n.js';
import es from '../utils/i18n-es.js';

const read = (p) => readFileSync(join(process.cwd(), p), 'utf8');
const EN = new Proxy({}, { get: (_, k) => t(String(k), 'en') }); // the English string of a key
const SEO = read('scripts/generate-seo-pages.js');
const gameL10n = readdirSync(join(process.cwd(), 'public/games'))
  .map((d) => `public/games/${d}/l10n.js`).filter((p) => existsSync(join(process.cwd(), p)));
// every file that holds Spanish a visitor reads
const ES_FILES = ['src/utils/i18n-es.js', 'src/data/word-glosses-es.js', 'scripts/generate-seo-pages.js', 'scripts/build-es-hub.mjs',
  'scripts/build-week-packs.mjs', 'scripts/build-grammar-pages.mjs', 'public/games/next-game.js', 'public/games/go-on.js', ...gameL10n];

describe('Spanish speaks with "tú": no voseo forms', () => {
  // a command of an -ar verb in voseo ends in a stressed á (deslizá, tocá, mirá). Words that rightly end in á: the future
  // (guardará) and a short list. The -é / -í commands are listed, because the past tense ends the same way (jugué, sentí).
  const OK_A = new Set(['está', 'mamá', 'papá', 'sofá', 'allá', 'acá', 'quizá', 'ojalá', 'panamá', 'canadá']);
  const LISTED = /(?<![A-Za-zñáéíóúü])(vos|sos|tenés|querés|podés|sabés|hacé|poné|leé|aprendé|volvé|escogé|elegí|escribí|decí|vení|seguí|repetí|abrí|imprimí|uní|fijate)(?![A-Za-zñáéíóúü])/gi;
  it.each(ES_FILES)('%s', (f) => {
    const text = read(f), bad = [];
    for (const m of text.matchAll(/[A-Za-zñáéíóúü]+á(?![A-Za-zñáéíóúü])/g)) {
      const w = m[0].toLowerCase();
      if (!OK_A.has(w) && !w.endsWith('rá')) bad.push(m[0]);
    }
    for (const m of text.matchAll(LISTED)) bad.push(m[0]);
    expect(bad).toEqual([]);
  });
  it('the check itself catches the form that was on the menu', () => {
    expect('Deslizá para repasar'.match(/[A-Za-zñáéíóúü]+á(?![A-Za-zñáéíóúü])/g)).toEqual(['Deslizá']);
  });
  it('the menu line', () => expect(es.flashcardsDesc).toBe('Desliza para repasar palabras'));
});

describe('Spanish promises "without internet" only where the English does', () => {
  const ES_OFF = /sin (necesidad de )?(conexi[oó]n|internet)|offline/i, EN_OFF = /offline|without internet/i;
  it('app strings: every Spanish string about working offline has an English one that says it too', () => {
    const bad = Object.keys(es).filter((k) => typeof es[k] === 'string' && ES_OFF.test(es[k]) && !EN_OFF.test(String(EN[k] || '')));
    expect(bad).toEqual([]);
  });
  it('the answer is "partly", as in English and Hebrew', () => {
    expect(EN.faq3A).toMatch(/^Partly\./);
    expect(es.faq3A).toBe('En parte. Después de tu primera visita la app se abre sin internet y puedes practicar las palabras que ya jugaste en este dispositivo. Las imágenes y sonidos nuevos, y la mayoría de las demás páginas, necesitan conexión.');
  });
  it('the trust card says what the English says: nothing to download, runs in the browser', () => {
    expect(EN.trustOffline).toBe('Nothing to download');
    expect(es.trustOffline).toBe('Nada que descargar');
    expect(es.trustOfflineDesc).toBe('Funciona en el navegador, en un teléfono, una tableta o una computadora.');
  });
  it('Spanish pages: no flat "works offline" line, no "Progressive Web App", and the FAQ answers "partly" in both places', () => {
    expect(SEO).not.toContain('Funciona sin conexión');
    expect(SEO).not.toContain('Progressive Web App');
    expect(SEO).not.toMatch(/¡Sí![^'<]*sin conexión/);
    const partly = 'En parte. Después de la primera visita la app se abre sin internet, con las palabras que ya se jugaron en ese dispositivo. Las imágenes y sonidos nuevos, y la mayoría de las demás páginas, necesitan conexión.';
    expect(SEO.split(partly).length - 1).toBe(2); // the page and its FAQ data
    expect(SEO).toContain('<p class="cta-sub">Gratis &middot; Sin anuncios &middot; Interfaz en español &middot; Nada que descargar</p>');
    expect(SEO).toContain('Gratis &middot; Sin anuncios &middot; Nada que descargar &middot; Sin registro</p>');
  });
});

describe('Spanish pages: words that said something else', () => {
  it('"tarjetas de memoria" are memory cards for a camera: the pages say "tarjetas de vocabulario"', () => {
    expect(SEO).not.toMatch(/tarjetas de memoria/i);
    expect(SEO).toContain('<h3>Tarjetas de vocabulario</h3>');
    expect(SEO.match(/con quizzes de fotos, tarjetas de vocabulario y retos de audio/g)).toHaveLength(3);
  });
  it('the lead of the Spanish home is one whole sentence', () => {
    expect(SEO).not.toContain('con fotos, pronunciación y español');
    expect(SEO).toContain('<p class="subtitle">App gratuita para niños de 6 a 12 años: cada palabra tiene imagen, audio en inglés y traducción al español.</p>');
  });
  it('the structured breadcrumb of a Spanish page is in Spanish, like the one on the page', () => {
    const blocks = SEO.split('const breadcrumbSchema = JSON.stringify(').slice(1).map((b) => b.slice(0, b.indexOf('});')));
    const spanish = blocks.filter((b) => /Inglés y español|Español/.test(b));
    expect(spanish).toHaveLength(3);
    for (const b of spanish) { expect(b).toContain("name: 'Inicio'"); expect(b).not.toMatch(/name: '(Home|Vocabulary|Printable Flashcards|Spanish & English)'/); }
    const idx = SEO.slice(SEO.indexOf('const esFcIndexBreadcrumb'), SEO.indexOf('const esFcIndexBreadcrumb') + 500);
    expect(idx).toContain("name: 'Inicio'"); expect(idx).toContain("name: 'Tarjetas para imprimir'");
    expect(SEO).not.toContain("name: 'Spanish & English'");
  });
  it('the flashcard pages: the play link does not read as "practise Spanish", and the print help is plain Spanish', () => {
    expect(SEO).toContain('¿Prefieres jugar? Practica estas palabras en línea gratis &rarr;');
    expect(SEO).toContain("{ name: 'Abre la página', text:");
    expect(SEO).not.toMatch(/al frente|refleja las páginas traseras|da vuelta una tarjeta|jueguen a memoria/);
    expect(SEO).toContain('Pon las tarjetas boca abajo y jueguen al juego de memoria: quien voltea una tarjeta dice la palabra en inglés.');
    expect(SEO.match(/que invierte las páginas del reverso para que las dos caras coincidan al imprimir/g)).toHaveLength(2);
  });
  it('the past simple rule says "most verbs", as the English does', () => {
    const g = read('scripts/build-grammar-pages.mjs');
    expect(g).toContain('La mayoría de los verbos añaden');
    expect(g).not.toContain('Casi todos los verbos');
  });
});

describe('Spanish app strings', () => {
  it('adjective agrees with both nouns', () => expect(es.welcomeDesc).toBe('Aprende nuevas palabras en inglés con divertidos quizzes y tarjetas.'));
  it('the games sort words into groups (clasifica), they do not put them in order', () => expect(es.arcadeGamesDesc).toBe('Dispara, deletrea y clasifica palabras en inglés'));
  it('the pass hint says the answers must be right, as in English and Hebrew', () => {
    expect(EN.ladderPassHint).toBe('Get {{need}} of {{total}} right to move on');
    expect(es.ladderPassHint).toBe('Necesitas {{need}} respuestas correctas de {{total}} para avanzar');
  });
  it('Word Zapper and Picture Bingo labels', () => {
    expect(read('public/games/word-zapper/l10n.js')).toContain("pillSpoken:CDEI('volume-2')+' Escucha cada palabra'");
    expect(read('public/games/picture-bingo/l10n.js')).toContain("call:'Palabra'");
  });
});

describe('Spanish privacy page says what a Spanish visitor really has', () => {
  // The Spanish home has no grade buttons and no "Start fresh" button (the hub has those texts in English and Hebrew only), and a game
  // opened in Spanish does not write the list of games played. So the grade and the list belong to the English and Hebrew
  // pages, and what a Spanish visitor can press to clear the note and the level is "Delete All Data" in the app.
  it('the code: no Spanish hub text, no played list in Spanish, the note and the level are kept in Spanish, Delete All clears them', async () => {
    const hub = read('scripts/hub/text.mjs'), esHub = hub.slice(hub.search(/^ {2}es: \{/m));
    expect(hub).toContain("fresh: 'Not you? Start fresh'"); expect(esHub.length).toBeGreaterThan(20);
    expect(esHub).not.toMatch(/fresh:|back:|cont:/); // the Spanish block holds the menu words only: no home page of games, no button
    expect(read('public/land-beacon.js')).toContain("!/^(es|ar)$/.test(new URLSearchParams(location.search).get('lang') || localStorage.getItem('cde_lang') || '')");
    expect(read('public/games/fit.js')).toContain("function keeps(lang){ return lang!=='ar'; }");
    expect(read('public/games/go-on.js')).toContain("var OFF=LANG==='ar';");
    const { deletedByDeleteAll } = await import('../utils/storage.js');
    for (const k of ['cde_fit', 'cde_go', 'cde_played', 'cde_grade']) expect(deletedByDeleteAll(k)).toBe(true);
  });
  it('the text: names the button that is there, and keeps the grade and the list for English and Hebrew', () => {
    const p = es.privacyStorageDesc;
    expect(p).toContain('Administrar Jugadores → "Eliminar Todos los Datos" borra también esta nota y ese nivel.');
    expect(p).toContain('Si usas el sitio en inglés o en hebreo, tampoco se nos envían el grado escolar');
    expect(p).not.toMatch(/Empezar de nuevo/);
  });
});
