// B1 (return measurement): /privacy/ must say, in en and he, that returns are counted as a rough bucket with no date and no code.
// es carries it too, together with the switch in public/land-beacon.js (last test).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const read = (f) => readFileSync(join(process.cwd(), 'src/utils', f), 'utf8');
describe('privacy copy for return counting (B1)', () => {
  it('en says it counts returning browsers, never which, with no date and no code', () => {
    expect(read('i18n.js')).toContain('We count how many browsers come back, never which');
    expect(read('i18n.js')).toContain('with no date and no code in it, is removed on that visit');
  });
  it('he carries the same sentence', () => {
    expect(read('i18n-he.js')).toContain('אנחנו סופרים כמה דפדפנים חוזרים, אף פעם לא אילו');
    expect(read('i18n-he.js')).toContain('בלי תאריך ובלי קוד, נמחק באותו ביקור');
  });
  it('es does not carry the English or Hebrew text', () => {
    expect(read('i18n-es.js')).not.toContain('We count how many browsers come back');
    expect(read('i18n-es.js')).not.toContain('סופרים כמה דפדפנים');
  });
  it('Spanish pages count it only together with that sentence', () => {
    const on = /var RET_ES = (true|false)/.exec(readFileSync(join(process.cwd(), 'public/land-beacon.js'), 'utf8'))[1] === 'true';
    expect(on).toBe(/cu[aá]ntos navegadores vuelven/i.test(read('i18n-es.js')));
  });
});
