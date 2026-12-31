import type { Language } from './strings.ts';

/** Yayindaki uygulamalar bu adresi acar: depo adi degisirse baglanti bozulur. */
const BASE_URL = 'https://balmonderb.github.io/HavaTakip/privacy';

/** Politika Turkce ve Ingilizce yayimlanir; diger dillerde Ingilizce sayfa acilir. */
export const privacyPolicyUrl = (language: Language): string =>
  `${BASE_URL}/${language === 'tr' ? 'tr' : 'en'}/`;
