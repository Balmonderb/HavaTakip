import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  dayIndex,
  dayStart,
  departureForArrival,
  effectivePlan,
  estimatedArrival,
  nextQuarter,
  onDay,
  planLimits,
  stepTime,
  tripTimeRequest,
} from '../src/lib/departure.ts';
import { parseFeedbackForm, sendFeedback } from '../src/lib/feedback.ts';
import { formatDay, whenLabel } from '../src/lib/format.ts';
import { UserError } from '../src/lib/http.ts';
import { FALLBACK_TTL_MS, MAX_ENTRIES, RouteCache, TRAFFIC_TTL_MS } from '../src/lib/route-cache.ts';
import { cachedEstimate, durationStatus, estimateDuration, isPermanentRouteError, type Estimate } from '../src/lib/route-estimate.ts';
import type { Route } from '../src/lib/routing.ts';
import { addRecent, parseRecent, type RecentTrip } from '../src/lib/history.ts';
import { isLanguage, LANGUAGES, pickLanguage, STRINGS } from '../src/lib/strings.ts';
import { suggestDeparture, suggestionExpired } from '../src/lib/suggest.ts';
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
  assert.ok(!isLanguage('ar') && !isLanguage('es'), 'kaldirilan dil tercihi telefonun diline doner');
  const monday = new Date(2026, 11, 14, 9, 0);
  for (const { code } of LANGUAGES) {
    const t = STRINGS[code];
    assert.equal(typeof t.result.suggest('09:00'), 'string', code);
    assert.ok(t.result.suggest('09:00').includes('09:00'), code);
    assert.ok(t.form.recentVia(5).includes('5'), code);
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
  // Ust sinirdan sonraki saat onerilmez: en iyi saat 1,5 sa sonra, sinir 1 sa sonra. Sinir icinde
  // 0,5 sa sonra cikan ikinci noktada yagmuru kacirir (1 sa ile esit, secilene daha yakin).
  const bounded = suggestDeparture(make(start + 2 * H), start - H, start + H);
  assert.equal(bounded?.departure.getTime(), start + 0.5 * H);
  // Alt sinirdan (plan bolumunun en erken saati) once de onerilmez: 1,5 sa elenir, 2 sa sonrasi acik.
  const late = suggestDeparture(make(start + 2 * H), start + 1.5 * H + 1, start + 3 * H);
  assert.equal(late?.departure.getTime(), start + 2 * H);
});

test('oneri, saati plan bolumunun en erken saatinden once kaldiysa gecmis sayilir', () => {
  const now = new Date(2026, 11, 18, 9, 7);
  const { min } = planLimits(3, now);
  assert.equal(suggestionExpired(min, 3, now), false);
  assert.equal(suggestionExpired(new Date(min.getTime() - 1), 3, now), true);
  assert.equal(suggestionExpired(new Date(min.getTime() + 30 * 60_000), 3, now), false);
});

test('yolculuk zamani: simdi, kalkis, varis', () => {
  const now = new Date(2026, 11, 15, 19, 52);
  assert.deepEqual(nextQuarter(now), new Date(2026, 11, 15, 20, 0));
  assert.deepEqual(nextQuarter(new Date(2026, 11, 15, 19, 44, 30)), new Date(2026, 11, 15, 20, 0));
  assert.deepEqual(tripTimeRequest({ timing: 'now' }, now), { departure: now.getTime() });
  // "Simdi" dakikaya asagi yuvarlanir: ayni dakikadaki istekler ayni onbellek anahtarini kullanir.
  assert.deepEqual(tripTimeRequest({ timing: 'now' }, new Date(2026, 11, 15, 19, 52, 41, 500)), {
    departure: now.getTime(),
  });
  assert.deepEqual(tripTimeRequest({ timing: 'depart', date: new Date(2026, 11, 15, 19, 0) }, new Date(2026, 11, 15, 19, 52, 59)), {
    departure: now.getTime(),
  });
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
  // Izin verilmisken gelen `not-allowed` (ör. iOS'ta Siri ve Dikte kapali) izin hatasi degildir.
  assert.equal(voiceError('not-allowed', true), 'unavailable');
  assert.equal(voiceError('aborted', true), null);
  assert.equal(voiceError('no-speech'), 'noMatch');
  assert.equal(voiceError('speech-timeout'), 'noMatch');
  assert.equal(voiceError('service-not-allowed'), 'unavailable');
  assert.equal(voiceError('language-not-supported'), 'unavailable');
  assert.equal(voiceError('network'), 'offline');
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
  const keys = new Set(codes.flatMap((code) => [voiceError(code), voiceError(code, true)]).filter((key) => key !== null));
  assert.deepEqual([...keys].sort(), ['denied', 'failed', 'noMatch', 'offline', 'unavailable']);
  for (const language of ['tr', 'en'] as const) {
    const voice = STRINGS[language].voice;
    for (const key of keys) assert.ok(voice[key].length > 0, `${language}.${key}`);
    assert.ok(voice.stop && voice.listening && voice.start('X').includes('X'));
  }
});

test('varmak istenen saate gore cikis: sure cikarilir, dakikaya asagi yuvarlanir', () => {
  const now = new Date(2026, 11, 18, 9, 0).getTime();
  const arrival = new Date(2026, 11, 18, 18, 0).getTime();
  // 4 sa 30 dk tam: 13:30.
  assert.deepEqual(departureForArrival(arrival, 4.5 * 3600, now), {
    departure: new Date(2026, 11, 18, 13, 30).getTime(),
    late: false,
  });
  // 2 sa 10 dk 20 sn: 15:49:40 asagi yuvarlanir, 15:49 (varisi kacirtmaz).
  assert.deepEqual(departureForArrival(arrival, 2 * 3600 + 10 * 60 + 20, now), {
    departure: new Date(2026, 11, 18, 15, 49).getTime(),
    late: false,
  });
  // Gece yarisini asan yolculuk: yarin 07:00 varis, 9 sa -> bugun 22:00.
  assert.equal(
    departureForArrival(new Date(2026, 11, 19, 7, 0).getTime(), 9 * 3600, now).departure,
    new Date(2026, 11, 18, 22, 0).getTime()
  );
  // Tam simdi cikmak gerekiyorsa gec degildir.
  assert.deepEqual(departureForArrival(now + 3_600_000, 3600, now), { departure: now, late: false });
});

test('varmak istenen saate yetisilemiyorsa cikis simdi, late true', () => {
  const now = new Date(2026, 11, 18, 9, 0).getTime();
  const arrival = new Date(2026, 11, 18, 11, 0).getTime();
  assert.deepEqual(departureForArrival(arrival, 3 * 3600, now), { departure: now, late: true });
});

test('cikis saatine gore tahmini varis dakikaya yukari yuvarlanir', () => {
  const departure = new Date(2026, 11, 18, 8, 0).getTime();
  assert.equal(estimatedArrival(departure, 2 * 3600), new Date(2026, 11, 18, 10, 0).getTime());
  assert.equal(estimatedArrival(departure, 2 * 3600 + 1), new Date(2026, 11, 18, 10, 1).getTime());
  // Cikis ile tahmini varis, varisa gore hesapla tutarli: varis kacirilmaz.
  const arrival = new Date(2026, 11, 18, 18, 0).getTime();
  const seconds = 5 * 3600 + 17 * 60 + 33;
  const { departure: leave } = departureForArrival(arrival, seconds, departure);
  assert.ok(estimatedArrival(leave, seconds) <= arrival);
});

test('− / + ceyrek saat kaydirir, sinirlarin disina cikmaz; gun secimi saati korur', () => {
  const now = new Date(2026, 11, 18, 9, 7);
  const min = nextQuarter(now); // 09:15
  const max = new Date(2026, 11, 31, 9, 7);
  assert.deepEqual(stepTime(new Date(2026, 11, 18, 10, 0), 1, min, max), new Date(2026, 11, 18, 10, 15));
  assert.deepEqual(stepTime(new Date(2026, 11, 18, 10, 0), -1, min, max), new Date(2026, 11, 18, 9, 45));
  // Izgara disindaki saat once oturtulur: 10:05 + -> 10:15, - -> 10:00.
  assert.deepEqual(stepTime(new Date(2026, 11, 18, 10, 5), 1, min, max), new Date(2026, 11, 18, 10, 15));
  assert.deepEqual(stepTime(new Date(2026, 11, 18, 10, 5), -1, min, max), new Date(2026, 11, 18, 10, 0));
  assert.deepEqual(stepTime(min, -1, min, max), min);
  assert.deepEqual(stepTime(max, 1, min, max), max);

  const evening = new Date(2026, 11, 18, 19, 30);
  assert.deepEqual(onDay(evening, 1, min, max, now), new Date(2026, 11, 19, 19, 30));
  assert.equal(dayIndex(onDay(evening, 5, min, max, now), now), 5);
  // Bugune donerken saat gecmisse en erken saate alinir.
  assert.deepEqual(onDay(new Date(2026, 11, 19, 8, 0), 0, min, max, now), min);
});

test('plan sinirlari ceyrek saat izgarasinda; − / + izgaradan cikmaz', () => {
  const Q = 15 * 60_000;
  const now = new Date(2026, 11, 18, 9, 7, 30);
  const { min, max } = planLimits(14, now);
  assert.deepEqual(min, new Date(2026, 11, 18, 9, 15));
  // 13 gun sonra 09:07 -> 09:00'a asagi oturtulur.
  assert.deepEqual(max, new Date(2026, 11, 31, 9, 0));
  assert.equal(max.getTime() % Q, 0);
  assert.equal(dayIndex(max, now), 13);
  // Sinira yakin + izgarada kalir (eskiden 09:00 -> 09:07 oluyordu).
  assert.deepEqual(stepTime(new Date(2026, 11, 31, 8, 45), 1, min, max), max);
  assert.deepEqual(stepTime(max, 1, min, max), max);
  assert.deepEqual(stepTime(max, -1, min, max), new Date(2026, 11, 31, 8, 45));
  // Sinirlarin disindaki saat en yakin sinira alinir.
  assert.deepEqual(stepTime(new Date(2027, 0, 5, 12, 0), -1, min, max), max);
  assert.deepEqual(stepTime(new Date(2026, 11, 18, 8, 0), 1, min, max), min);
  assert.deepEqual(onDay(new Date(2026, 11, 18, 23, 0), 13, min, max, now), max);
  // Saat degisimini asan aralikta da sinir takvim gunu ve saatiyle sayilir.
  const spring = new Date(2026, 2, 20, 10, 0);
  assert.deepEqual(planLimits(14, spring).max, new Date(2026, 3, 2, 10, 0));
});

test('varisa gore cikis: saniyeler yuzunden yanlis "gec" denmez', () => {
  const arrival = new Date(2026, 11, 18, 11, 0).getTime();
  // Gereken cikis 10:00:10; simdi 10:00:05 -> 5 sn pay var, gec degil.
  const now = new Date(2026, 11, 18, 10, 0, 5).getTime();
  assert.deepEqual(departureForArrival(arrival, 3600 - 10, now), {
    departure: new Date(2026, 11, 18, 10, 0).getTime(),
    late: false,
  });
  // 1 sn gec: hemen cik.
  const after = new Date(2026, 11, 18, 10, 0, 11).getTime();
  assert.deepEqual(departureForArrival(arrival, 3600 - 10, after), { departure: after, late: true });
});

test('whenLabel gun hesabini dayIndex ile yapar', () => {
  const t = STRINGS.en;
  const now = new Date(2026, 11, 18, 23, 50);
  assert.equal(whenLabel(new Date(2026, 11, 18, 23, 55), t, now), `${t.form.today} 23:55`);
  assert.equal(whenLabel(new Date(2026, 11, 19, 0, 5), t, now), `${t.form.tomorrow} 00:05`);
  // 2+ gun sonrasi gun adiyla yazilir.
  const later = new Date(2026, 11, 20, 0, 5);
  assert.equal(whenLabel(later, t, now), `${formatDay(later, t)} 00:05`);
  const far = new Date(2026, 11, 30, 14, 15);
  assert.equal(whenLabel(far, t, now), `${formatDay(far, t)} 14:15`);
});

const route = (duration: number, source: Route['source']): Route => ({ steps: [], distance: 1, duration, source });
const STOPS = [
  { latitude: 41, longitude: 29 },
  { latitude: 40, longitude: 33 },
];

test('plan bolumundeki sure secilen saatteki trafikle sorulur', async () => {
  const now = new Date(2026, 11, 18, 9, 0).getTime();
  const asked: number[] = [];
  // Trafikli servis: aksam 17:00 sonrasi 2 sa, oncesi 1,5 sa.
  const fetch = async (_stops: unknown, departure: Date) => {
    asked.push(departure.getTime());
    return route(departure.getHours() >= 17 ? 7200 : 5400, 'google');
  };
  const at17 = new Date(2026, 11, 18, 17, 0);
  assert.deepEqual(await estimateDuration(STOPS, [], { mode: 'depart', date: at17 }, now, fetch), {
    seconds: 7200,
    source: 'google',
  });
  assert.deepEqual(asked, [at17.getTime()]);

  // Varis: once varis saatiyle, sonra bulunan cikis saatiyle sorulur (sonuc ekraniyla ayni).
  asked.length = 0;
  const arrive = new Date(2026, 11, 18, 18, 0);
  const estimate = await estimateDuration(STOPS, [], { mode: 'arrive', date: arrive }, now, fetch);
  assert.deepEqual(asked, [arrive.getTime(), arrive.getTime() - 7200_000]);
  assert.equal(estimate.seconds, 5400);

  // Gecmiste kalan cikis simdiye alinir.
  asked.length = 0;
  await estimateDuration(STOPS, [], { mode: 'depart', date: new Date(now - 60_000) }, now, fetch);
  assert.deepEqual(asked, [now]);
});

test('plan suresi onbellekten: cikista tek kayit, trafikli varista iki kayit, OSRM varista bir', () => {
  const now = new Date(2026, 11, 18, 9, 0, 30).getTime();
  const stored = new Map<number, Route>();
  const asked: number[] = [];
  const peek = (_stops: unknown, departure: Date) => {
    asked.push(departure.getTime());
    return stored.get(departure.getTime());
  };

  // Cikis: secilen saatte tek kayit; gecmisteyse dakikaya yuvarlanmis simdiye bakilir.
  const at17 = new Date(2026, 11, 18, 17, 0);
  assert.equal(cachedEstimate(STOPS, [], { mode: 'depart', date: at17 }, now, peek), undefined);
  stored.set(at17.getTime(), route(7200, 'google'));
  assert.deepEqual(cachedEstimate(STOPS, [], { mode: 'depart', date: at17 }, now, peek), { seconds: 7200, source: 'google' });
  asked.length = 0;
  cachedEstimate(STOPS, [], { mode: 'depart', date: new Date(now - 3_600_000) }, now, peek);
  assert.deepEqual(asked, [new Date(2026, 11, 18, 9, 0).getTime()]);

  // Trafikli varis: varis saati ve bulunan cikis saati gerekir; ikincisi yoksa sure yok.
  const arrive = new Date(2026, 11, 18, 19, 30);
  stored.set(arrive.getTime(), route(7200, 'apple'));
  assert.equal(cachedEstimate(STOPS, [], { mode: 'arrive', date: arrive }, now, peek), undefined);
  stored.set(arrive.getTime() - 7200_000, route(5400, 'apple'));
  asked.length = 0;
  assert.deepEqual(cachedEstimate(STOPS, [], { mode: 'arrive', date: arrive }, now, peek), { seconds: 5400, source: 'apple' });
  assert.deepEqual(asked, [arrive.getTime(), arrive.getTime() - 7200_000]);

  // OSRM varis: sure saate bagli degil, tek kayit yeter.
  const arriveOsrm = new Date(2026, 11, 18, 20, 0);
  stored.set(arriveOsrm.getTime(), route(3000, 'osrm'));
  asked.length = 0;
  assert.deepEqual(cachedEstimate(STOPS, [], { mode: 'arrive', date: arriveOsrm }, now, peek), { seconds: 3000, source: 'osrm' });
  assert.deepEqual(asked, [arriveOsrm.getTime()]);
});

test('rota onbellegi: trafikli servis varken OSRM yedegi saate bagli ve kisa sureli', () => {
  let clock = 1_000_000;
  const cache = new RouteCache<Route>(() => true, () => clock);
  // Apple / Google hata verip OSRM'e dusuldu: yalnizca o saat icin tutulur.
  cache.set('A', 'depart|1', route(100, 'osrm'));
  assert.deepEqual(cache.get('A', 'depart|1'), route(100, 'osrm'));
  assert.equal(cache.get('A', 'depart|2'), undefined);
  assert.equal(cache.get('A', 'arrive|1'), undefined);
  // Suresi dolunca yeniden sorulur.
  clock += FALLBACK_TTL_MS;
  assert.equal(cache.get('A', 'depart|1'), undefined);
  // Trafikli sonuc daha uzun tutulur ama o da eskir: trafik yeniden sorulur.
  cache.set('A', 'depart|1', route(150, 'apple'));
  clock += TRAFFIC_TTL_MS - 1;
  assert.deepEqual(cache.get('A', 'depart|1'), route(150, 'apple'));
  clock += 1;
  assert.equal(cache.get('A', 'depart|1'), undefined);
});

test('rota onbellegi: yalnizca OSRM varken saatten bagimsiz, trafikli servis saate gore; hata saklanmaz', () => {
  const cache = new RouteCache<Route>();
  cache.set('A', 'depart|1', route(100, 'osrm'));
  assert.deepEqual(cache.get('A', 'arrive|999'), route(100, 'osrm'));
  cache.set('B', 'depart|1', route(200, 'google'));
  assert.deepEqual(cache.get('B', 'depart|1'), route(200, 'google'));
  assert.equal(cache.get('B', 'depart|2'), undefined);
  assert.equal(cache.get('C', 'depart|1'), undefined);

  assert.ok(isPermanentRouteError(new UserError('samePlace')));
  assert.ok(isPermanentRouteError(new UserError('noRoad')));
  assert.ok(!isPermanentRouteError(new UserError('network')));
  assert.ok(!isPermanentRouteError(new Error('x')));
});

test('rota onbellegi: en fazla MAX_ENTRIES kayit, dolunca en eskisi silinir', () => {
  const cache = new RouteCache<Route>(() => true);
  for (let i = 0; i < MAX_ENTRIES; i++) cache.set('A', String(i), route(i + 1, 'google'));
  // Sinirdayken var olan kaydin uzerine yazmak hicbir kaydi silmez.
  cache.set('A', '0', route(999, 'google'));
  assert.equal(cache.get('A', '0')?.duration, 999);
  assert.equal(cache.get('A', '1')?.duration, 2);
  // Yeni kayit: en eski (ilk eklenen) silinir, ikincisi kalir.
  cache.set('A', 'new', route(500, 'google'));
  assert.equal(cache.get('A', '0'), undefined);
  assert.equal(cache.get('A', '1')?.duration, 2);
  assert.equal(cache.get('A', 'new')?.duration, 500);
});

test('plan suresi durumu: bos, hazir, hata (Yeniden dene ile tekrar), yukleniyor', () => {
  const estimate: Estimate = { seconds: 600, source: 'apple' };
  const failure = { route: 'R', time: 'depart|1', attempt: 0, error: new Error('x') };
  assert.deepEqual(durationStatus(null, 'depart|1', 0, undefined, null), { status: 'idle', fetch: false });
  assert.deepEqual(durationStatus('R', 'depart|1', 0, estimate, failure), { status: 'ready', seconds: 600, fetch: false });
  // Hata veren saatte arkada istek atilmaz.
  assert.deepEqual(durationStatus('R', 'depart|1', 0, undefined, failure), {
    status: 'failed',
    error: failure.error,
    fetch: false,
  });
  // Yeniden dene (deneme sayisi artar) ya da baska saat: yeniden sorulur.
  assert.deepEqual(durationStatus('R', 'depart|1', 1, undefined, failure), { status: 'loading', fetch: true });
  assert.deepEqual(durationStatus('R', 'depart|2', 0, undefined, failure), { status: 'loading', fetch: true });
  assert.deepEqual(durationStatus('S', 'depart|1', 0, undefined, failure), { status: 'loading', fetch: true });
});

test('gecerli plan: secim saklanir, saat her seferinde araliga cekilir', () => {
  const now = new Date(2026, 11, 18, 9, 7);
  // Gecmiste kalan secim en erken saate (09:15) alinir.
  const past = effectivePlan({ mode: 'depart', date: new Date(2026, 11, 18, 8, 0) }, 14, now);
  assert.deepEqual(past.date, new Date(2026, 11, 18, 9, 15));
  assert.equal(past.atMin, true);
  assert.equal(past.day, 0);
  // Araliktaki secim degismez.
  const tomorrow = new Date(2026, 11, 19, 8, 30);
  const inRange = effectivePlan({ mode: 'arrive', date: tomorrow }, 14, now);
  assert.deepEqual(inRange.date, tomorrow);
  assert.equal(inRange.mode, 'arrive');
  assert.equal(inRange.day, 1);
  assert.equal(inRange.atMin || inRange.atMax, false);
  // Tahminin sonundan sonrasi son gecerli saate (son gun 09:00) cekilir.
  const late = effectivePlan({ mode: 'depart', date: new Date(2026, 11, 31, 20, 0) }, 14, now);
  assert.deepEqual(late.date, new Date(2026, 11, 31, 9, 0));
  assert.equal(late.atMax, true);
  assert.equal(late.day, 13);
  // Zaman ilerleyince ayni secimden yeni saat turetilir.
  const later = effectivePlan({ mode: 'depart', date: new Date(2026, 11, 18, 9, 15) }, 14, new Date(2026, 11, 18, 9, 20));
  assert.deepEqual(later.date, new Date(2026, 11, 18, 9, 30));
  assert.deepEqual(dayStart(2, now), new Date(2026, 11, 20));
});
