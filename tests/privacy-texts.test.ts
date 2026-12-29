import assert from 'node:assert/strict';
import { test } from 'node:test';

import { errorMessage, UserError } from '../src/lib/http.ts';
import { privacyPolicyUrl } from '../src/lib/privacy.ts';
import { LANGUAGES, STRINGS } from '../src/lib/strings.ts';

test('gizlilik politikasi: Turkcede Turkce, diger dillerde Ingilizce sayfa acilir', () => {
  assert.equal(privacyPolicyUrl('tr'), 'https://balmonderb.github.io/HavaTakip/privacy/tr/');
  for (const { code } of LANGUAGES) {
    if (code !== 'tr') {
      assert.equal(privacyPolicyUrl(code), 'https://balmonderb.github.io/HavaTakip/privacy/en/', code);
    }
  }
});

test('gizlilik ve gecmis metinleri her dilde dolu ve cevrilmis', () => {
  const texts = (code: keyof typeof STRINGS): Record<string, string> => {
    const { privacy, history, errors } = STRINGS[code];
    return { ...privacy, ...history, openPage: errors.openPage, clearHistory: errors.clearHistory };
  };
  const english = texts('en');
  for (const { code } of LANGUAGES) {
    for (const [key, text] of Object.entries(texts(code))) {
      assert.ok(text.trim(), `${code} ${key}`);
      if (code !== 'en') assert.notEqual(text, english[key], `${code} ${key}`);
    }
  }
});

test('arama notu servisin adini, Ispanyolca baglanti sayfanin Ingilizce oldugunu soyler', () => {
  for (const { code } of LANGUAGES) assert.match(STRINGS[code].privacy.searchNote, /Photon/, code);
  assert.match(STRINGS.es.privacy.policy, /inglés/);
});

test('silme dugmesinin ekran okuyucu adi gorunen yaziyla baslar ve ne silinecegini soyler', () => {
  for (const { code } of LANGUAGES) {
    const { clear, clearLabel, confirmText } = STRINGS[code].history;
    // Sesle denetimde gorunen yazi soylenir, ad onunla baslamali.
    assert.ok(clearLabel.startsWith(clear) && clearLabel.length > clear.length, code);
    assert.match(clearLabel, /widget/, code);
    assert.match(confirmText, /widget/, code);
  }
});

test('sayfa acma ve silme hatalari kendi metinleriyle gosterilir', () => {
  for (const { code } of LANGUAGES) {
    const t = STRINGS[code];
    assert.equal(errorMessage(new UserError('openPage'), t), t.errors.openPage, code);
    assert.equal(errorMessage(new UserError('clearHistory'), t), t.errors.clearHistory, code);
  }
});
