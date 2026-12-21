// A2189 (12-21 trust-claims audit): creating a Class Battle room keeps a keyed hash of the creator's IP for 10 minutes
// (api/_lib/battleStore.js, cde_battle_creates). The privacy policy (en/he/es) and the /battle/ page must say so.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const read = (p) => readFileSync(join(process.cwd(), p), 'utf8');

describe('Class Battle IP-hash disclosure', () => {
  it('the store still keeps the hash for CREATE_WINDOW_MS = 10 minutes (what the text promises)', () => {
    const src = read('api/_lib/battleStore.js');
    expect(src).toContain('CREATE_WINDOW_MS = 10 * 60 * 1000');
    expect(src).toContain('cde_battle_creates');
  });
  it('the privacy policy says so in en, he and es, with the 10 minutes and "not linked"', () => {
    expect(read('src/utils/i18n.js')).toMatch(/hashed\) form of the creator's network address for 10 minutes\. It is not linked to the room/);
    expect(read('src/utils/i18n-he.js')).toContain('צורה מגובבת (האש) של כתובת הרשת של יוצר החדר. היא אינה מקושרת');
    expect(read('src/utils/i18n-es.js')).toContain('versión codificada (hash) de la dirección de red de quien la crea. No está vinculada');
  });
  it('the /battle/ page says so in en and he', () => {
    expect(read('public/battle/index.html')).toContain('scrambled (hashed) form of the creator');
    expect(read('public/battle/battle-l10n.js')).toContain('צורה מגובבת (האש) של כתובת הרשת של יוצר החדר');
  });
  it('the Last-updated dates moved off 22 November', () => {
    expect(read('src/utils/i18n.js')).toContain('Last updated: December 21, 2026');
    expect(read('src/utils/i18n-he.js')).toContain('עודכן לאחרונה: 21 בדצמבר 2026');
    expect(read('src/utils/i18n-es.js')).toContain('Última actualización: 21 de diciembre de 2026');
  });
});
