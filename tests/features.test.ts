import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nextQuarter, tripTimeRequest } from '../src/lib/departure.ts';
import { parseFeedbackForm, sendFeedback } from '../src/lib/feedback.ts';
import { formatDay } from '../src/lib/format.ts';
import { addRecent, parseRecent, type RecentTrip } from '../src/lib/history.ts';
import { isLanguage, LANGUAGES, pickLanguage, STRINGS } from '../src/lib/strings.ts';
import { suggestDeparture } from '../src/lib/suggest.ts';
import { createVoiceLock, speechLocale, transcriptOf, voiceError } from '../src/lib/voice.ts';
import type { Trip } from '../src/lib/trip.ts';
import type { Hourly } from '../src/lib/weather.ts';

const place = (name: string, latitude: number) => ({ name, latitude, longitude: 0 });
const trip = (from: string, to: string, lat: number): RecentTrip => ({
  origin: place(from, lat), destination: place(to, lat + 1), via: [], avoid: [],
});

test('son aramalar: en yeni basta, tekrarlar silinir, en fazla 3', () => {
  let list: RecentTrip[] = [];
  list = addRecent(list, trip('A', 'B', 1));
  list = addRecent(list, trip('C', 'D', 3));
  list = addRecent(list, trip('A', 'B', 1));
  assert.deepEqual(list.map((t) => t.origin.name), ['A', 'C']);
  list = addRecent(addRecent(list, trip('E', 'F', 5)), trip('G', 'H', 7));
  assert.deepEqual(list.map((t) => t.origin.name), ['G', 'E', 'A']);
  assert.deepEqual(parseRecent(JSON.stringify(list)), list);
  assert.deepEqual(parseRecent('bozuk'), []);
  assert.deepEqual(parseRecent('[{"origin":1}]'), []);
});

const PREFILL =
  'https://docs.google.com/forms/d/e/1FAIpQLSabc-123/viewform?usp=pp_url' +
  '&entry.111=MESSAGE&entry.222=TYPE&entry.333=VERSION&entry.444=DATE';

test('geri bildirim formu onceden doldurulmus linkten cozulur ve arka planda gonderilir', async (t) => {
  const form = parseFeedbackForm(PREFILL);
  assert.deepEqual(form, {
    action: 'https://docs.google.com/forms/d/e/1FAIpQLSabc-123/formResponse',
    fields: { message: 'entry.111', type: 'entry.222', version: 'entry.333', date: 'entry.444' },
  });
  assert.equal(parseFeedbackForm(PREFILL.replace('&entry.444=DATE', '')), null);
  assert.equal(parseFeedbackForm('https://evil.com/forms/d/e/x/viewform?entry.1=MESSAGE'), null);
  assert.equal(parseFeedbackForm(undefined), null);

  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('ok'));
  await sendFeedback(form!, { message: 'Harika & hızlı', type: 'bug', version: '1.0.0', date: '2026-12-15' });
  const [url, init] = fetch.mock.calls[0].arguments as unknown as [string, RequestInit];
  assert.equal(url, form!.action);
  assert.equal(init.method, 'POST');
  assert.equal(
    String(init.body),
    'entry.111=Harika%20%26%20h%C4%B1zl%C4%B1&entry.222=bug&entry.333=1.0.0&entry.444=2026-12-15'
  );
});

test('tum diller tam ve kendi tarih bicimini kullanir', () => {
  assert.deepEqual(LANGUAGES.map((l) => l.code), ['en', 'tr']);
  const monday = new Date(2026, 11, 14, 9, 0);
  for (const { code } of LANGUAGES) {
    const t = STRINGS[code];
    assert.equal(typeof t.result.suggest('09:00'), 'string', code);
    assert.ok(t.result.suggest('09:00').includes('09:00'), code);
    assert.ok(t.form.recentVia(5).length > 0, code);
    assert.ok(formatDay(monday, t).includes('14'), code);
    assert.equal(t.locale.days.length, 7, code);
    assert.equal(t.locale.months.length, 12, code);
  }
  assert.equal(formatDay(monday, STRINGS.tr), 'Pzt 14 Ara');
  assert.deepEqual(Object.keys(STRINGS).sort(), ['en', 'tr']);
});

test('daha iyi kalkis saati onerir, iyilesme yoksa onermez', () => {
  const H = 3_600_000;
  const start = Math.floor(Date.now() / H) * H + 24 * H; // yarin, tam saat
  // Her nokta icin 24 saatlik tahmin; kalkistan sonraki ilk 2 saat yagmurlu (dikkat), sonrasi acik.
  const hourly = (rainyUntil: number): Hourly => {
    const time = Array.from({ length: 24 }, (_, i) => (start - 6 * H + i * H) / 1000);
    const rainy = time.map((s) => s * 1000 < rainyUntil);
    return {
      time,
      weather_code: rainy.map((r) => (r ? 63 : 0)),
      is_day: time.map(() => 1),
      temperature_2m: time.map(() => 15),
      precipitation: rainy.map((r) => (r ? 3 : 0)),
      precipitation_probability: time.map(() => 0),
      snowfall: time.map(() => 0),
      wind_gusts_10m: time.map(() => 10),
      visibility: time.map(() => 20000),
    };
  };
  const offsets = [0, 3600];
  const make = (rainyUntil: number): Trip => {
    const forecast = { hourly: [hourly(rainyUntil), hourly(rainyUntil)], offsets };
    const points = offsets.map((o) => ({
      latitude: 0, longitude: 0, distance: 0, path: [], eta: new Date(start + o * 1000),
      weather: null, severity: 'caution' as const,
    }));
    return { distance: 1, duration: 3600, source: 'osrm', points, forecast };
  };

  const suggestion = suggestDeparture(make(start + 2 * H), start - H);
  assert.ok(suggestion);
  // Tahmin en yakin saatten okunur: 1,5 saat sonra cikan da yagmuru kacirir ve en yakin iyi saattir.
  assert.equal(suggestion.departure.getTime(), start + 1.5 * H);
  assert.deepEqual(suggestion.points.map((p) => p.severity), ['good', 'good']);

  const allGood = make(0);
  allGood.points = allGood.points.map((p) => ({ ...p, severity: 'good' }));
  assert.equal(suggestDeparture(allGood, start - H), null);
  assert.equal(suggestDeparture({ ...make(start + 2 * H), forecast: undefined }), null);
});

test('yolculuk zamani: simdi, kalkis, varis', () => {
  const now = new Date(2026, 11, 15, 19, 52);
  assert.deepEqual(nextQuarter(now), new Date(2026, 11, 15, 20, 0));
  assert.deepEqual(nextQuarter(new Date(2026, 11, 15, 19, 44, 30)), new Date(2026, 11, 15, 20, 0));
  assert.deepEqual(tripTimeRequest({ timing: 'now' }, now), { departure: now.getTime() });
  const later = new Date(2026, 11, 16, 8, 0);
  assert.deepEqual(tripTimeRequest({ timing: 'depart', date: later }, now), { departure: later.getTime() });
  // Secici acik kalirken saat gectiyse kalkis simdi olur.
  const past = new Date(2026, 11, 15, 19, 0);
  assert.deepEqual(tripTimeRequest({ timing: 'depart', date: past }, now), { departure: now.getTime() });
  assert.deepEqual(tripTimeRequest({ timing: 'arrive', date: later }, now), {
    departure: later.getTime(),
    arrival: later.getTime(),
  });
});

test('yalnizca EN ve TR desteklenir, digerleri guvenle Ingilizceye duser', () => {
  assert.ok(isLanguage('en'));
  assert.ok(isLanguage('tr'));
  // Eski surumlerden kayitli kalmis olabilecek diller artik gecersiz.
  for (const old of ['es', 'fr', 'ar', 'hi', 'zh', 'EN', '', null, undefined, 42]) {
    assert.equal(isLanguage(old), false, String(old));
  }
  assert.equal(pickLanguage(['de', 'tr', 'en']), 'tr');
  assert.equal(pickLanguage(['fr', null, 'en']), 'en');
  assert.equal(pickLanguage(['zh', 'ar']), 'en');
  assert.equal(pickLanguage([]), 'en');
});

test('rehber: her dilde ayni adimlar, bos metin yok', () => {
  const count = STRINGS.tr.tutorial.steps.length;
  for (const { code } of LANGUAGES) {
    const tutorial = STRINGS[code].tutorial;
    assert.equal(tutorial.steps.length, count, code);
    assert.deepEqual(tutorial.steps.map((s) => s.icon), STRINGS.tr.tutorial.steps.map((s) => s.icon), code);
    for (const step of tutorial.steps) assert.ok(step.title && step.body, code);
    assert.match(tutorial.stepOf(2, count), /2/, code);
  }
});

test('sesli giris: tanima dili uygulama dilini izler', () => {
  assert.equal(speechLocale('tr'), 'tr-TR');
  assert.equal(speechLocale('en'), 'en-US');
  for (const { code } of LANGUAGES) assert.match(speechLocale(code), /^[a-z]{2}-[A-Z]{2}$/);
});

test('sesli giris: hata kodlari kullanici mesajina cevrilir, durdurma hata sayilmaz', () => {
  assert.equal(voiceError('aborted'), null);
  assert.equal(voiceError('not-allowed'), 'denied');
  assert.equal(voiceError('no-speech'), 'noMatch');
  assert.equal(voiceError('speech-timeout'), 'noMatch');
  assert.equal(voiceError('service-not-allowed'), 'unavailable');
  assert.equal(voiceError('language-not-supported'), 'unavailable');
  assert.equal(voiceError('network'), 'failed');
  assert.equal(voiceError('bilinmeyen'), 'failed');
  for (const code of ['not-allowed', 'no-speech', 'service-not-allowed', 'network']) {
    const key = voiceError(code);
    assert.ok(key && STRINGS.tr.voice[key] && STRINGS.en.voice[key]);
  }
});

test('sesli giris: ilk sonucun metni kirpilarak alinir, bos sonuc yok sayilir', () => {
  assert.equal(transcriptOf({ results: [{ transcript: '  Ankara ' }, { transcript: 'Antalya' }] }), 'Ankara');
  assert.equal(transcriptOf({ results: [{ transcript: '   ' }] }), null);
  assert.equal(transcriptOf({ results: [] }), null);
  assert.equal(transcriptOf({}), null);
});

test('sesli giris: ayni anda yalnizca bir kutu dinleyebilir', () => {
  const lock = createVoiceLock();
  let changes = 0;
  const unsubscribe = lock.subscribe(() => changes++);
  assert.equal(lock.claim('origin'), true);
  assert.equal(lock.claim('origin'), true);
  assert.equal(lock.claim('destination'), false);
  lock.release('destination');
  assert.equal(lock.owner(), 'origin');
  lock.release('origin');
  assert.equal(lock.owner(), null);
  assert.equal(lock.claim('destination'), true);
  assert.equal(changes, 3);
  unsubscribe();
  lock.release('destination');
  assert.equal(changes, 3);
});

test('sesli giris: her hata ve durum metni iki dilde de var', () => {
  const codes = ['aborted', 'audio-capture', 'interrupted', 'bad-grammar', 'language-not-supported',
    'network', 'no-speech', 'not-allowed', 'service-not-allowed', 'busy', 'client',
    'speech-timeout', 'too-many-requests', 'unknown'];
  const keys = new Set(codes.map(voiceError).filter((key) => key !== null));
  assert.deepEqual([...keys].sort(), ['denied', 'failed', 'noMatch', 'unavailable']);
  for (const language of ['tr', 'en'] as const) {
    const voice = STRINGS[language].voice;
    for (const key of keys) assert.ok(voice[key].length > 0, `${language}.${key}`);
    assert.ok(voice.stop && voice.listening && voice.start('X').includes('X'));
  }
});
