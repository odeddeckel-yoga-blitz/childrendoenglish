// An error report carries no IP address, but the error service works out an approximate place (country, region, city)
// when the report arrives and keeps it on the report. The privacy policy lists what a report contains in two
// paragraphs (privacyThirdPartyDesc and privacyRightsErrors); both must name the place, in en, he and es.
//
// PRIVACY_DATE_ON_PUSH_DAY: this change alters the policy text, so on the day it goes live set `privacyUpdated` in
// src/utils/i18n.js, i18n-he.js and i18n-es.js to that day, and the three dates pinned in
// battleIpHashDisclosure.test.js with them. The date is not set here on purpose: the live day is not known yet.
import { describe, it, expect } from 'vitest';
import { t } from '../utils/i18n';
import he from '../utils/i18n-he.js';
import es from '../utils/i18n-es.js';

const text = (key, lang) => (lang === 'he' ? he[key] : lang === 'es' ? es[key] : t(key, 'en'));

const KEYS = ['privacyThirdPartyDesc', 'privacyRightsErrors'];
const PLACE = {
  en: 'its language and time-zone settings, an approximate location (country, region and city) that the error service works out on arrival, and the steps just before',
  he: 'הגדרות השפה ואזור הזמן שלו, מיקום משוער (מדינה, אזור ועיר) ששירות השגיאות קובע כשהדוח מגיע אליו, והצעדים שלפני השגיאה',
  es: 'su idioma y zona horaria, una ubicación aproximada (país, región y ciudad) que el servicio de errores calcula al recibir el informe, y los pasos justo antes',
};
// The old list went straight from the time zone to the steps.
const OLD = {
  en: 'time-zone settings, and the steps',
  he: 'ואזור הזמן שלו, והצעדים',
  es: 'zona horaria, y los pasos',
};

describe('privacy policy: an error report carries an approximate place', () => {
  for (const lang of ['en', 'he', 'es']) {
    for (const key of KEYS) {
      it(`${lang} ${key} names the approximate location`, () => {
        const s = text(key, lang);
        expect(s).toContain(PLACE[lang]);
        expect(s).not.toContain(OLD[lang]);
      });
    }
  }
  it('the Hebrew and Spanish lines are their own text, not the English fallback', () => {
    for (const key of KEYS) {
      expect(he[key]).toMatch(/[א-ת]/);
      expect(es[key]).toMatch(/ubicación/);
      expect(he[key]).not.toMatch(/approximate location/);
      expect(es[key]).not.toMatch(/approximate location/);
    }
  });
});
