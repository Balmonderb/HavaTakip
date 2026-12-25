import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { buildTimeline, pointAt, sampleTimeline, splitAroundSamples } from '../src/lib/geo.ts';
import { findMapsUrl, parseDirectionsUrl, readSharedRoute } from '../src/lib/maps-link.ts';
import { visibleMarkers } from '../src/lib/markers.ts';
import { putShared, takeShared } from '../src/lib/shared-inbox.ts';
import { STRINGS } from '../src/lib/strings.ts';
import { clearRouteCache, setAppleRouter } from '../src/lib/routing.ts';
import { cachedEstimate, estimateDuration } from '../src/lib/route-estimate.ts';
import { planTrip, routeArrivingBy, type TripPoint } from '../src/lib/trip.ts';
import { shareMessage } from '../src/lib/trip-text.ts';
import { fetchWeather, severityOf, weatherAt, type Weather } from '../src/lib/weather.ts';
import { EMPTY_WIDGET, widgetTimeline } from '../src/lib/widget-data.ts';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  clearRouteCache();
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
    avoid: [],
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

test('Apple Haritalar cok durakli link ve kacinma tercihleri', () => {
  const apple = parseDirectionsUrl(
    'https://maps.apple.com/directions?source=%C4%B0zmir&destination=Antalya' +
      '&waypoint=Bodrum,%20Mu%C4%9Fla&waypoint=37.8746,32.4932&mode=driving&avoid=tolls,highways'
  );
  assert.deepEqual(apple, {
    origin: { name: 'İzmir' },
    destination: { name: 'Antalya' },
    via: [{ name: 'Bodrum, Muğla' }, { location: { latitude: 37.8746, longitude: 32.4932 } }],
    driving: true,
    avoid: ['tolls', 'highways'],
  });
  assert.equal(parseDirectionsUrl('https://maps.apple.com/directions?destination=Antalya&mode=walking')?.driving, false);
  assert.deepEqual(parseDirectionsUrl('https://maps.google.com/?saddr=A&daddr=B&dirflg=ht')?.avoid, ['tolls', 'highways']);
  assert.equal(parseDirectionsUrl('https://maps.google.com/?saddr=A&daddr=B&dirflg=ht')?.driving, true);

  // Google'in data= bicimindeki secenek blogu: 1b otoyol, 2b ucretli yol, 3b feribot.
  const google = parseDirectionsUrl(
    'https://www.google.com/maps/dir/Izmir/Antalya/data=!4m11!4m10!1m0!1m0!2m3!1b1!2b1!3b0!3e0'
  );
  assert.deepEqual(google?.avoid, ['highways', 'tolls']);
  assert.equal(google?.driving, true);
});

test('cok durakli rota: ara duraklar ve varis kaybolmaz', async () => {
  const names = (route: Awaited<ReturnType<typeof readSharedRoute>>) =>
    [route.origin, ...route.via, route.destination].map((stop) => stop?.name);
  const full = 'https://www.google.com/maps/dir/%C4%B0zmir/Bodrum,+Mu%C4%9Fla/Konya/Antalya/';
  assert.deepEqual(names(parseDirectionsUrl(full)!), ['İzmir', 'Bodrum, Muğla', 'Konya', 'Antalya']);

  // Sayfada once yalnizca uclari iceren link gelse de duraklisi secilir.
  const short = 'https://www.google.com/maps/dir/?api=1&origin=Izmir&destination=Antalya';
  const reply = `<meta content="${short}"><a href="${full}">`;
  globalThis.fetch = async () =>
    Object.defineProperty(new Response(reply), 'url', { value: 'https://maps.app.goo.gl/x' });
  assert.deepEqual(names(await readSharedRoute('https://maps.app.goo.gl/x')), ['İzmir', 'Bodrum, Muğla', 'Konya', 'Antalya']);
});

test('paylasilan metin bir kez ve bozulmadan alinir', () => {
  const link = 'https://www.google.com/maps/dir/%C4%B0zmir/Bodrum,+Mu%C4%9Fla/Antalya/';
  putShared(link);
  assert.equal(takeShared(), link);
  assert.equal(takeShared(), null);
});

test('bos paylasim yok sayilir, okunamayan ve linksiz paylasim hata verir', async () => {
  for (const blank of ['', '   ', '\n', ' \t\r\n']) {
    putShared('onceki');
    putShared(blank);
    assert.equal(takeShared(), null, JSON.stringify(blank));
  }
  putShared(null);
  assert.equal(takeShared(), '');
  await assert.rejects(readSharedRoute(''), { key: 'noMapsLink' });

  putShared('merhaba');
  const text = takeShared();
  assert.equal(text, 'merhaba');
  await assert.rejects(readSharedRoute(text!), { key: 'noMapsLink' });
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

test('varisa gore kalkis: sure cikarilir, trafikli serviste kalkis saatiyle yeniden sorulur', async () => {
  const stops = [{ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 1 }];
  const now = new Date(2026, 11, 15, 8, 0).getTime();
  const arrival = new Date(2026, 11, 15, 18, 0).getTime();
  const asked: number[] = [];
  setAppleRouter({
    // Ilk soru (varis saatiyle) 5 sa, ikinci soru (bulunan kalkisla) 5 sa 30 dk 20 sn surer.
    route: async (_, { departure }) => {
      asked.push(departure);
      const duration = asked.length === 1 ? 5 * 3600 : 5.5 * 3600 + 20;
      return { distance: 1000, duration, steps: [{ points: [[0, 0], [1, 1]], distance: 1000, duration }] };
    },
  });
  try {
    const result = await routeArrivingBy(stops, arrival, [], now);
    assert.deepEqual(asked, [arrival, new Date(2026, 11, 15, 13, 0).getTime()]);
    // 18:00 - 5:30:20 = 12:29:40, dakikaya asagi: 12:29.
    assert.equal(result.departure, new Date(2026, 11, 15, 12, 29).getTime());
    assert.equal(result.late, false);

    const tooLate = await routeArrivingBy(stops, new Date(2026, 11, 15, 10, 0).getTime(), [], now);
    assert.equal(tooLate.departure, now);
    assert.equal(tooLate.late, true);
  } finally {
    setAppleRouter(null);
  }
});

test('plan bolumu ve sonuc ayni anda sorarsa rota bir kez istenir (varista iki kez)', async () => {
  const origin = { name: 'A', latitude: 0, longitude: 0 };
  const destination = { name: 'B', latitude: 1, longitude: 1 };
  // Tahmin araligi disinda: hava durumu istegi atilmaz, yalnizca rota sayilir.
  const at = new Date(Date.now() + 30 * 86_400_000);
  at.setSeconds(0, 0);
  let asked = 0;
  setAppleRouter({
    route: async () => {
      asked++;
      await new Promise((resolve) => setTimeout(resolve, 10));
      return { distance: 1000, duration: 3600, steps: [{ points: [[0, 0], [1, 1]], distance: 1000, duration: 3600 }] };
    },
  });
  try {
    const request = { origin, destination, via: [], departure: at.getTime() };
    const stops = [origin, destination];
    await Promise.all([estimateDuration(stops, [], { mode: 'depart', date: at }), planTrip(request)]);
    assert.equal(asked, 1);

    clearRouteCache();
    asked = 0;
    await Promise.all([
      estimateDuration(stops, [], { mode: 'arrive', date: at }),
      planTrip({ ...request, arrival: at.getTime() }),
    ]);
    assert.equal(asked, 2);
  } finally {
    setAppleRouter(null);
  }
});

test('plan suresi: istekten sonra ayni sure onbellekten okunur, 30 dk sonra eskir', async (t) => {
  const now = new Date(2026, 11, 15, 8, 0).getTime();
  t.mock.timers.enable({ apis: ['Date'], now });
  const stops = [{ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 1 }];
  let asked = 0;
  setAppleRouter({
    route: async () => {
      asked++;
      const duration = asked === 1 ? 3600 : 4000;
      return { distance: 1000, duration, steps: [{ points: [[0, 0], [1, 1]], distance: 1000, duration }] };
    },
  });
  try {
    const plans = [
      { mode: 'depart' as const, date: new Date(2026, 11, 15, 10, 0) },
      { mode: 'arrive' as const, date: new Date(2026, 11, 15, 18, 0) },
    ];
    for (const plan of plans) {
      asked = 0;
      assert.equal(cachedEstimate(stops, [], plan, now), undefined);
      const estimate = await estimateDuration(stops, [], plan, now);
      assert.deepEqual(cachedEstimate(stops, [], plan, now), estimate);
      // Varista ikinci soru (bulunan cikisla) da onbellekte: hazir olan sure onun suresi.
      assert.equal(estimate.seconds, plan.mode === 'arrive' ? 4000 : 3600);
    }
    t.mock.timers.tick(31 * 60_000);
    for (const plan of plans) assert.equal(cachedEstimate(stops, [], plan, Date.now()), undefined);
  } finally {
    setAppleRouter(null);
  }
});

test('paylasim metni ozeti verir, yalnizca sorunlu noktalarin ayrintisini yazar', () => {
  const place = (name: string) => ({ name, latitude: 0, longitude: 0 });
  const request = { origin: place('İstanbul, Türkiye'), destination: place('Ankara'), via: [], departure: 0 };
  const point = (hour: number, distance: number, weather: Weather | null, severity: TripPoint['severity']): TripPoint => ({
    latitude: 0, longitude: 0, path: [], eta: new Date(2026, 11, 13, hour, 0), distance, weather, severity,
  });
  const trip = {
    distance: 450_000, duration: 5 * 3600, source: 'osrm' as const,
    points: [
      point(9, 0, CLEAR, 'good'),
      point(11, 200_000, { ...CLEAR, code: 65, precipitation: 6.5, precipitationProbability: 90, gusts: 40.4 }, 'danger'),
      point(14, 450_000, null, 'unknown'),
    ],
  };
  const lines = shareMessage(request, trip, STRINGS.en).split('\n');
  assert.equal(lines[0], 'İstanbul → Ankara');
  assert.equal(lines[1], 'Sun 13 Dec 09:00 – 14:00 · 450 km · 5 h 0 min');
  assert.equal(lines[2], 'Dangerous weather at 1 point, No forecast for 1 point');
  assert.match(lines[4], /^🟢 09:00 · 0 km · .+ \d+° /);
  assert.match(lines[5], /^🔴 11:00 · 200 km · /);
  assert.equal(lines[6], '    6.5 mm precipitation · 90% chance · gusts 40 km/h');
  assert.equal(lines[8], '    This time is beyond the forecast range');
  assert.equal(lines.at(-1), 'Weather: Open-Meteo.com · HavaTakip');
});
