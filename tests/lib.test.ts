import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { changeDay, timeSlots, toDate } from '../src/lib/departure.ts';
import { buildTimeline, pointAt, sampleTimeline, splitAroundSamples } from '../src/lib/geo.ts';
import { findMapsUrl, parseDirectionsUrl, readSharedRoute } from '../src/lib/maps-link.ts';
import { visibleMarkers } from '../src/lib/markers.ts';
import { STRINGS } from '../src/lib/strings.ts';
import type { TripPoint } from '../src/lib/trip.ts';
import { fetchWeather, severityOf, weatherAt, type Weather } from '../src/lib/weather.ts';
import { EMPTY_WIDGET, widgetTimeline } from '../src/lib/widget-data.ts';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const DIR =
  'https://www.google.com/maps/dir/%C4%B0stanbul/Ankara,+T%C3%BCrkiye/@40.4,29.3,8z/data=!3m1!4b1' +
  '!4m14!4m13!1m5!1m1!1s0x14ca:0x7b!2m2!1d28.9784!2d41.0082!1m5!1m1!1s0x14d3:0x58!2m2!1d32.8597!2d39.9334!3e0';

test('paylasilan metinden harita linkini bulur, baska siteleri reddeder', () => {
  assert.equal(findMapsUrl('Yol tarifi\nhttps://maps.app.goo.gl/AbC?g_st=ic'), 'https://maps.app.goo.gl/AbC?g_st=ic');
  assert.equal(findMapsUrl('https://evil.com/maps/dir/a/b'), undefined);
  assert.equal(findMapsUrl('https://google.com.evil.com/maps/dir/a/b'), undefined);
  assert.equal(findMapsUrl('merhaba'), undefined);
});

test('yol linkinden ad ve koordinatlari okur', () => {
  assert.deepEqual(parseDirectionsUrl(DIR), {
    origin: { name: 'İstanbul', location: { latitude: 41.0082, longitude: 28.9784 } },
    destination: { name: 'Ankara, Türkiye', location: { latitude: 39.9334, longitude: 32.8597 } },
    via: [],
    driving: true,
  });
});

test('ara durak ve surukleyerek eklenen noktalari sirayla okur', () => {
  const route = parseDirectionsUrl(
    'https://www.google.com/maps/dir/41.0,29.0/Bolu/39.9,32.8/data=!4m16!4m15' +
      '!1m5!3m4!1m2!1d30.1!2d40.7!3s0x1:0x2!1m5!1m1!1s0x3:0x4!2m2!1d31.6!2d40.73!1m0!3e2'
  );
  assert.deepEqual(route?.origin, { location: { latitude: 41, longitude: 29 } });
  assert.deepEqual(
    route?.via.map((v) => v.location),
    [
      { latitude: 40.7, longitude: 30.1 },
      { latitude: 40.73, longitude: 31.6 },
    ]
  );
  assert.equal(route?.driving, false);
});

test('diger link bicimleri', () => {
  const api = parseDirectionsUrl(
    'https://www.google.com/maps/dir/?api=1&origin=41,29&destination=Ankara&waypoints=Bolu|40.8,30.4&travelmode=driving'
  );
  assert.deepEqual(api?.destination, { name: 'Ankara' });
  assert.equal(api?.via.length, 2);
  const old = parseDirectionsUrl('https://maps.google.com/?saddr=My+Location&daddr=Bolu+to:Ankara&dirflg=d');
  assert.equal(old?.origin, undefined);
  assert.deepEqual(old?.via, [{ name: 'Bolu' }]);
  assert.equal(parseDirectionsUrl('https://www.google.com/maps/dir//Ankara/')?.origin, undefined);
  assert.deepEqual(parseDirectionsUrl('https://www.google.com/maps/dir//Ankara/')?.destination, { name: 'Ankara' });
  assert.equal(parseDirectionsUrl('https://www.google.com/maps/place/Ankara/@39.9,32.8,11z'), undefined);
  const consent = `https://consent.google.com/m?continue=${encodeURIComponent(DIR)}&gl=DE`;
  assert.equal(parseDirectionsUrl(consent)?.origin?.name, 'İstanbul');
});

test('kisa linki yonlendirmeden ya da sayfa iceriginden acar', async () => {
  const reply = (url: string, body = '') => {
    globalThis.fetch = async () => Object.defineProperty(new Response(body), 'url', { value: url });
  };
  reply(DIR);
  assert.equal((await readSharedRoute('https://maps.app.goo.gl/x')).origin?.name, 'İstanbul');
  reply('https://maps.app.goo.gl/x', `<a href="${DIR}">`);
  assert.equal((await readSharedRoute('https://maps.app.goo.gl/x')).origin?.name, 'İstanbul');
  reply('https://www.google.com/maps/place/Ankara');
  await assert.rejects(readSharedRoute('https://maps.app.goo.gl/x'), { key: 'notDirections' });
});

const STEPS = [
  { points: [{ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 1 }], distance: 100, duration: 1800 },
  { points: [{ latitude: 0, longitude: 1 }, { latitude: 0, longitude: 2 }], distance: 100, duration: 5400 },
  { points: [{ latitude: 0, longitude: 2 }], distance: 0, duration: 0 },
];

test('zaman cizelgesi adim hizlarini korur ve toplam sureye olceklenir', () => {
  const timeline = buildTimeline(STEPS, 14400);
  assert.deepEqual(timeline.map((p) => p.time), [0, 3600, 14400]);
  assert.equal(pointAt(timeline, 9000).longitude, 1.5);
  const samples = sampleTimeline(timeline);
  assert.equal(samples.length, 9);
  assert.equal(samples[8].distance, 200);
});

test('rota parcalari araliksiz birlesir', () => {
  const timeline = buildTimeline(STEPS, 7200);
  const parts = splitAroundSamples(timeline, sampleTimeline(timeline));
  for (let i = 1; i < parts.length; i++) assert.deepEqual(parts[i][0], parts[i - 1].at(-1));
  assert.equal(parts[0][0].longitude, 0);
  assert.equal(parts.at(-1)?.at(-1)?.longitude, 2);
});

const CLEAR: Weather = {
  code: 0, isDay: true, temperature: 20, precipitation: 0,
  precipitationProbability: 0, snowfall: 0, gusts: 10, visibility: 20000,
};

test('onem dereceleri', () => {
  assert.equal(severityOf(null), 'unknown');
  assert.equal(severityOf(CLEAR), 'good');
  assert.equal(severityOf({ ...CLEAR, gusts: 55 }), 'caution');
  assert.equal(severityOf({ ...CLEAR, precipitation: 0.2, temperature: 1 }), 'caution');
  assert.equal(severityOf({ ...CLEAR, code: 95 }), 'danger');
  assert.equal(severityOf({ ...CLEAR, visibility: 100 }), 'danger');
});

test('tahmin varis saatine gore secilir, aralik disinda null doner', async () => {
  const hour = (n: number) => [n, n + 1];
  const hourly = {
    time: [3600, 7200], weather_code: hour(0), is_day: [1, 1], temperature_2m: hour(10),
    precipitation: hour(0), precipitation_probability: hour(0), snowfall: hour(0),
    wind_gusts_10m: hour(0), visibility: [null, null],
  };
  assert.equal(weatherAt(hourly, new Date(5300 * 1000))?.temperature, 10);
  assert.equal(weatherAt(hourly, new Date(5500 * 1000))?.temperature, 11);
  assert.equal(weatherAt(hourly, new Date(20000 * 1000)), null);
  const far = new Date(Date.now() + 40 * 86_400_000);
  assert.deepEqual(await fetchWeather([{ latitude: 0, longitude: 0, eta: far }]), [null]);
});

test('haritada az isaretci gosterir ama en kotu havayi ve secimi atlamaz', () => {
  const severities = Array.from({ length: 25 }, (_, i) => 
    i === 7 ? ('danger' as const) : ('good' as const)
  );
  const shown = visibleMarkers(severities, 3);
  assert.ok(shown.length <= 7);
  for (const i of [0, 3, 7, 24]) assert.ok(shown.includes(i));
  assert.deepEqual(visibleMarkers(['good', 'good', 'good'], null), [0, 1, 2]);
});

test('widget gecilen noktalari dusurur ve varistan sonra bosalir', () => {
  const now = new Date(2026, 11, 13, 8, 0);
  const at = (hour: number) => new Date(2026, 11, 13, hour, 0);
  const points = [9, 10, 11].map(
    (hour, i): TripPoint => ({
      latitude: 0, longitude: 0, distance: 0, path: [], eta: at(hour), weather: CLEAR,
      severity: i === 1 ? 'danger' : 'good',
    })
  );
  const before = widgetTimeline(points, 'A → B', STRINGS.en, now);
  assert.deepEqual(before.map((entry) => entry.date), [now, at(10), at(11), at(12)]);
  assert.equal(before[0].props.status, 'Danger at 1 point');
  assert.equal(before[0].props.updated, 'Forecast: Sun 13 Dec 08:00');
  assert.deepEqual(before[1].props.rows.map((row) => row.time), ['10:00', '11:00']);
  assert.equal(before[2].props.severity, 'good');
  assert.equal(before[3].props, EMPTY_WIDGET);

  const during = widgetTimeline(points, 'A → B', STRINGS.tr, new Date(2026, 11, 13, 10, 20));
  assert.equal(during[0].props.rows[0].time, '10:00');
  assert.deepEqual(during.map((entry) => entry.date.getHours()), [10, 11, 12]);
});

test('kalkis zamani', () => {
  const now = new Date(2026, 11, 31, 14, 10);
  assert.equal(timeSlots(0, now)[0], 14 * 60 + 30);
  assert.equal(timeSlots(1, now).length, 48);
  assert.deepEqual(toDate({ day: 1, minutes: 510 }, now), new Date(2027, 0, 1, 8, 30));
  assert.deepEqual(toDate({ day: 0, minutes: 60 }, now), now);
  assert.deepEqual(changeDay({ day: 0, minutes: null }, 2, now), { day: 2, minutes: 480 });
  assert.deepEqual(changeDay({ day: 2, minutes: 480 }, 0, now), { day: 0, minutes: null });
});
