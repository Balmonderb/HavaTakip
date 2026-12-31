import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { Window } from 'happy-dom';

import { privacyPolicyUrl } from '../src/lib/privacy.ts';
import { LANGUAGES, STRINGS } from '../src/lib/strings.ts';

type PageLanguage = 'tr' | 'en';
const PAGES: PageLanguage[] = ['tr', 'en'];

/** Yayindaki adresin depodaki dosyasi; GitHub Pages `docs/site` klasorunu `/HavaTakip/` altinda yayimlar. */
function siteFile(address: string): URL {
  const { origin, pathname } = new URL(address);
  assert.equal(origin, 'https://balmonderb.github.io');
  assert.ok(pathname.startsWith('/HavaTakip/'), pathname);
  const path = pathname.slice('/HavaTakip/'.length);
  return new URL(`../docs/site/${path}${path.endsWith('/') ? 'index.html' : ''}`, import.meta.url);
}

const parser = new (new Window().DOMParser)();
const load = (language: PageLanguage) =>
  parser.parseFromString(readFileSync(siteFile(privacyPolicyUrl(language)), 'utf8'), 'text/html');
const pages = { tr: load('tr'), en: load('en') };

/** Gorunen metin; HTML yorumlari dahil degildir. */
function text(language: PageLanguage, selector: string): string {
  const element = pages[language].querySelector(selector);
  assert.ok(element, `${language}: ${selector} yok`);
  return element.textContent.replace(/\s+/g, ' ').trim();
}

const elements = (language: PageLanguage, selector: string) => [...pages[language].querySelectorAll(selector)];
const hrefs = (language: PageLanguage) => elements(language, 'a').map((link) => link.getAttribute('href') ?? '');

test('AC-1: her sayfanin dili, tek h1 basligi ve viewport ayari var, betik yok', () => {
  for (const language of PAGES) {
    assert.equal(pages[language].documentElement.getAttribute('lang'), language);
    assert.equal(elements(language, 'h1').length, 1, language);
    const viewport = pages[language].querySelector('meta[name="viewport"]')?.getAttribute('content') ?? '';
    assert.match(viewport, /width=device-width/, language);
    assert.equal(elements(language, 'script').length, 0, language);
  }
});

test('sayfalar baska siteden dosya yuklemez', () => {
  for (const language of PAGES) {
    // Ogenin kendisi degil metni karsilastirilir: hata iletisi DOM agacini yazmaya calisip cokuyordu.
    const loading = elements(language, '[src], [srcset], [style], iframe, object, embed, form');
    assert.deepEqual(loading.map((element) => element.outerHTML), [], language);
    const files = elements(language, 'link').map((link) => link.getAttribute('href') ?? '');
    assert.deepEqual(files, ['../style.css'], language);
    const css = siteFile(new URL(files[0], privacyPolicyUrl(language)).href);
    assert.ok(existsSync(css), language);
    assert.doesNotMatch(readFileSync(css, 'utf8'), /@import|url\(/i);
  }
});

test('AC-2: yururluk ve guncelleme tarihleri gecerli ve iki sayfada ayni', () => {
  const dates = (language: PageLanguage) =>
    elements(language, 'time').map((time) => {
      const value = time.getAttribute('datetime') ?? '';
      assert.match(value, /^\d{4}-\d{2}-\d{2}$/, language);
      const format = new Intl.DateTimeFormat(language === 'tr' ? 'tr' : 'en-GB', { dateStyle: 'long', timeZone: 'UTC' });
      assert.equal(time.textContent.trim(), format.format(new Date(value)), language);
      return value;
    });
  const [effective, updated, ...rest] = dates('tr');
  assert.ok(effective && updated && rest.length === 0, 'yururluk ve son guncelleme tarihi olmali');
  assert.ok(updated >= effective, 'son guncelleme yururlukten once olamaz');
  assert.deepEqual(dates('en'), [effective, updated]);
  assert.match(text('tr', '.dates'), /Yürürlük tarihi: .+ Son güncelleme: /);
  assert.match(text('en', '.dates'), /Effective date: .+ Last updated: /);
});

// Yer tutucular yayina kadar kalir, sonra gercek bilgiyle degisir; test iki durumda da gecer.
test('AC-2: yayinci ve e-posta gorunur, iki sayfada ayni; biri doldurulup digeri unutulamaz', () => {
  const contact = (language: PageLanguage) => {
    const values = elements(language, '#contact li').map((item) =>
      item.textContent.replace(/\s+/g, ' ').replace(/^[^:]*:/, '').trim()
    );
    return { publisher: values[0], email: values[1] };
  };
  const { publisher, email } = contact('tr');
  assert.ok(publisher, 'yayinci bos');
  assert.match(email ?? '', /^(CONTACT_EMAIL_TBD|[^\s@]+@[^\s@]+\.[^\s@]+)$/);
  assert.deepEqual(contact('en'), { publisher, email });
  for (const language of PAGES) {
    const left = text(language, 'body').match(/\w+_TBD\b/g) ?? [];
    assert.deepEqual(left, [publisher, email].filter((value) => value.endsWith('_TBD')), language);
  }
});

test('AC-2: yer tutucular vurgulanir ve gizli degildir', () => {
  for (const language of PAGES) {
    const left = text(language, 'body').match(/\w+_TBD\b/g) ?? [];
    const marked = elements(language, 'mark').map((element) => element.textContent.trim());
    assert.deepEqual(marked, left, language);
    assert.equal(elements(language, '[hidden], [aria-hidden]').length, 0, language);
  }
});

test('AC-3: her sayfa verinin gittigi servisleri adiyla yazar', () => {
  const services = ['Photon', 'Apple', 'Google Routes', 'OSRM', 'Open-Meteo', 'OpenStreetMap', 'Google Maps', 'Google Forms'];
  for (const language of PAGES) {
    const section = text(language, '#services');
    for (const name of services) assert.ok(section.includes(name), `${language}: ${name}`);
  }
});

test('iki sayfanin yapisi, bolumleri ve dis baglantilari ayni', () => {
  const outline = (language: PageLanguage) =>
    elements(language, 'body *').map((element) => `${element.tagName}#${element.id}.${element.className}`);
  assert.deepEqual(outline('en'), outline('tr'));

  const external = (language: PageLanguage) => hrefs(language).filter((href) => /^\w+:/.test(href));
  assert.deepEqual(external('en'), external('tr'));
  for (const href of external('tr')) assert.match(href, /^(https|mailto):/);

  for (const language of PAGES) {
    assert.deepEqual(
      elements(language, 'main > section').map((section) => section.id),
      ['summary', 'services', 'on-device', 'deletion', 'feedback', 'security', 'contact', 'changes'],
      language
    );
  }
});

test('sayfa ici baglantilarin hedefi var, kimlikler tekrarlanmaz', () => {
  for (const language of PAGES) {
    const ids = elements(language, '[id]').map((element) => element.id);
    assert.equal(new Set(ids).size, ids.length, language);
    const targets = hrefs(language).filter((href) => href.startsWith('#'));
    assert.ok(targets.length > 0, language);
    for (const target of targets) assert.ok(ids.includes(target.slice(1)), `${language}: ${target}`);
  }
});

test('dil baglantisi, uygulamanin actigi diger sayfaya gider', () => {
  for (const [language, other] of [['tr', 'en'], ['en', 'tr']] as const) {
    const links = elements(language, 'nav a');
    assert.equal(links.length, 1, language);
    assert.equal(new URL(links[0].getAttribute('href') ?? '', privacyPolicyUrl(language)).href, privacyPolicyUrl(other));
    assert.equal(links[0].getAttribute('lang'), other);
    assert.equal(links[0].getAttribute('hreflang'), other);
  }
});

test('uygulamanin her dildeki baglantisi depodaki bir sayfayi acar', () => {
  for (const { code } of LANGUAGES) assert.ok(existsSync(siteFile(privacyPolicyUrl(code))), code);
  // Sayfalar, kendi sayfasi olmayan dilleri adiyla sayar; yeni dil eklenince metin de degismeli.
  const others = LANGUAGES.map(({ code }) => code).filter((code) => code !== 'tr' && code !== 'en');
  assert.deepEqual(others, ['es'], 'dil listesi degisti: sayfalarin "changes" bolumunu ve bu testi guncelleyin');
  assert.match(text('tr', '#changes'), /İspanyolca/);
  assert.match(text('en', '#changes'), /Spanish/);
});

test('AC-19: cihazda kalanlar ve silme bolumleri yedekleri, silme bolumu Android geri yuklemesini anlatir', () => {
  for (const section of ['#on-device', '#deletion']) {
    assert.match(text('tr', section), /yede[kğ]/i, section);
    assert.match(text('en', section), /backup/i, section);
  }
  assert.match(text('tr', '#deletion'), /Android[^.]*yeniden yükle[^.]*geri getirebilir/);
  assert.match(text('en', '#deletion'), /Android[^.]*reinstall[^.]*may bring back/);
  assert.match(text('tr', '#deletion'), /iPhone[^.]*yedekte[^.]*widget/);
  assert.match(text('en', '#deletion'), /iPhone[^.]*backup[^.]*widget/);
});

test('hava durumu servisine rotanin baslangici ve sonunun da gittigi iki yerde yazar', () => {
  assert.equal(text('tr', '#services').match(/başlangıcı ve sonu dahil/gi)?.length, 2);
  assert.equal(text('en', '#services').match(/including its start and end/gi)?.length, 2);
});

test('silme bolumu dugmeyi uygulamadaki adiyla anlatir', () => {
  for (const language of PAGES) {
    const { clear } = STRINGS[language].history;
    assert.ok(text(language, '#deletion').includes(`“${clear}”`), `${language}: ${clear}`);
  }
});

/** Bolumde, kaliplarin hepsini iceren tek bir cumle var mi; sozcuklerin sirasi serbesttir. */
function assertSays(language: PageLanguage, selector: string, ...patterns: RegExp[]) {
  const sentences = text(language, selector).split(/(?<=[.!?])\s+/);
  const found = sentences.some((sentence) => patterns.every((pattern) => pattern.test(sentence)));
  assert.ok(found, `${language} ${selector}: ${patterns.join(' ve ')} iceren cumle yok`);
}

test('AC-35: silme bolumu servislerdeki sureleri, silme istegini ve gondermeyi durdurmayi anlatir', () => {
  // Open-Meteo gunlukleri 90 gun sonra siler; digerlerinin suresini bilmiyoruz.
  assertSays('tr', '#deletion', /Open-Meteo/, /(?<!\d)90 gün/, /sil/i);
  assertSays('en', '#deletion', /Open-Meteo/, /\b90 days\b/, /delet/i);
  assertSays('tr', '#deletion', /servis/i, /süre/i, /bilmiyoruz|bilmeyiz/i);
  assertSays('en', '#deletion', /services/i, /how long/i, /(do not|don[’']t) know/i);
  // Silme istegi servise yapilir; servislerin politikalari "services" bolumundedir.
  assertSays('tr', '#deletion', /silinmesi/i, /servis/i, /başvur|iletişim|ulaş/i);
  assertSays('en', '#deletion', /delet/i, /service/i, /contact|ask/i);
  // Veri gondermeyi durdurmak.
  assertSays('tr', '#deletion', /durdur/i, /kaldır/i);
  assertSays('en', '#deletion', /\bstop/i, /uninstall/i);
  // Geri bildirim ayridir: onu biz, 12 ay sonra sileriz.
  assertSays('tr', '#feedback', /(?<!\d)12 ay/, /sileriz|siliyoruz/i);
  assertSays('en', '#feedback', /\bwe delete\b/i, /\b12 months\b/);
  for (const language of PAGES) {
    const links = elements(language, '#deletion a').map((link) => link.getAttribute('href'));
    for (const target of ['#services', '#feedback']) assert.ok(links.includes(target), `${language}: ${target}`);
  }
});
