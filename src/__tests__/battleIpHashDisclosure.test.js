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
  it('the privacy policy says so in en, he and es: 10 minutes, apart from the room, no "not linked" promise', () => {
    expect(read('src/utils/i18n.js')).toMatch(/hashed\) form of the creator's network address\. We use it for up to 10 minutes and delete it soon after\. It is kept apart from the room/);
    expect(read('src/utils/i18n-he.js')).toMatch(/צורה מגובבת \(האש\) של כתובת הרשת של יוצר החדר\. אנחנו משתמשים בה עד 10 דקות/);
    expect(read('src/utils/i18n-es.js')).toMatch(/versión codificada \(hash\) de la dirección de red de quien la crea\. La usamos durante 10 minutos como máximo/);
    for (const f of ['src/utils/i18n.js', 'src/utils/i18n-he.js', 'src/utils/i18n-es.js', 'public/battle/index.html', 'public/battle/battle-l10n.js'])
      expect(read(f)).not.toMatch(/not linked to the room|אינה מקושרת לחדר|לא מקושרת לחדר|No está vinculada a la sala|Nothing else was stored|שום דבר אחר לא נשמר/);
  });
  it('the /battle/ page says so in en and he', () => {
    expect(read('public/battle/index.html')).toContain('scrambled (hashed) form of the creator');
    expect(read('public/battle/battle-l10n.js')).toContain('צורה מגובבת (האש) של כתובת הרשת של יוצר החדר');
  });
  it('the policy says Delete All leaves the random test numbers (public/arm-bit.js, kit_arm_*), and the dates match', () => {
    expect(read('src/utils/i18n.js')).toContain('Last updated: December 22, 2026');
    expect(read('public/arm-bit.js')).toContain("'kit_arm_'");
    expect(read('src/utils/i18n.js')).toContain('The random test numbers described above stay');
    expect(read('src/utils/i18n-he.js')).toContain('מספרי ההשוואה האקראיים שתוארו למעלה נשארים');
    expect(read('src/utils/i18n-es.js')).toContain('Los números al azar descritos arriba se quedan');
    expect(read('src/utils/i18n-he.js')).toContain('עודכן לאחרונה: 22 בדצמבר 2026');
    expect(read('src/utils/i18n-es.js')).toContain('Última actualización: 22 de diciembre de 2026');
  });
});
