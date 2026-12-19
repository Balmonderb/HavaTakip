import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  dayIndex,
  departureForArrival,
  estimatedArrival,
  nextQuarter,
  onDay,
  stepTime,
  tripTimeRequest,
} from '../src/lib/departure.ts';
import { parseFeedbackForm, sendFeedback } from '../src/lib/feedback.ts';
import { formatDay } from '../src/lib/format.ts';
import { addRecent, parseRecent, type RecentTrip } from '../src/lib/history.ts';
import { LANGUAGES, STRINGS } from '../src/lib/strings.ts';
import { suggestDeparture } from '../src/lib/suggest.ts';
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
  assert.equal(LANGUAGES.length, 7);
  const monday = new Date(2026, 11, 14, 9, 0);
  for (const { code } of LANGUAGES) {
    const t = STRINGS[code];
    assert.equal(typeof t.result.suggest('09:00'), 'string', code);
    assert.ok(t.result.suggest('09:00').includes('09:00'), code);
    // Arapcada 2 tek kelimeyle (ikil) yazilir, rakam gecmeyebilir.
    assert.ok(t.form.recentVia(5).length > 0, code);
    assert.ok(formatDay(monday, t).includes('14'), code);
    assert.equal(t.locale.days.length, 7, code);
    assert.equal(t.locale.months.length, 12, code);
  }
  assert.equal(formatDay(monday, STRINGS.zh), '12月14日 周一');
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

test('dil listesinde her dilin bayragi var', () => {
  for (const { code, flag } of LANGUAGES) assert.match(flag, /^\p{Regional_Indicator}{2}$/u, code);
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
