import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test, type TestContext } from 'node:test';

import { searchPlaces } from '../src/lib/places.ts';
import { fetchRoute } from '../src/lib/routing.ts';
import { LANGUAGES, STRINGS } from '../src/lib/strings.ts';
import * as suggest from '../src/lib/suggest.ts';
import type { Trip, TripPoint, TripRequest } from '../src/lib/trip.ts';
import { details, shareMessage, summarize } from '../src/lib/trip-text.ts';
import { severityOf, weatherAt, type Hourly, type Weather } from '../src/lib/weather.ts';
import { EMPTY_WIDGET, widgetTimeline } from '../src/lib/widget-data.ts';

const H = 3_600_000;
/** Yarin, tam saat. */
const START = Math.floor(Date.now() / H) * H + 24 * H;

type Hour = { rain?: number | null; snow?: number | null; gusts?: number | null };

/** START'a gore saat saat tahmin; verilmeyen deger sorunsuzdur, null serviste olmayan deger. */
function forecast(at: (hour: number) => Hour = () => ({})): Hourly {
  const hours = Array.from({ length: 24 }, (_, i) => i - 6);
  const value = (key: keyof Hour, fallback: number) =>
    hours.map((h) => {
      const given = at(h)[key];
      return given === undefined ? fallback : given;
    });
  return {
    time: hours.map((h) => (START + h * H) / 1000),
    weather_code: hours.map(() => 0),
    is_day: hours.map(() => 1),
    temperature_2m: hours.map(() => 15),
    precipitation: value('rain', 0),
    precipitation_probability: hours.map(() => 0),
    snowfall: value('snow', 0),
    wind_gusts_10m: value('gusts', 10),
    visibility: hours.map(() => 20000),
  };
}

/** Iki noktali yolculuk; verilmezse START'ta cikar ve bir saat surer. */
function makeTrip(hourly: Hourly, extra: Partial<Trip> = {}, departure = START, seconds = 3600): Trip {
  const offsets = [0, seconds];
  const points: TripPoint[] = offsets.map((offset) => {
    const eta = new Date(departure + offset * 1000);
    const weather = weatherAt(hourly, eta);
    return { latitude: 0, longitude: 0, distance: 0, path: [], eta, weather, severity: severityOf(weather) };
  });
  return {
    distance: 1,
    duration: seconds,
    source: 'osrm',
    points,
    forecast: { hourly: [hourly, hourly], offsets },
    ...extra,
  };
}

const NOW = START - 6 * H;
const rainAt = (...hours: number[]) => forecast((h) => (hours.includes(h) ? { rain: 3 } : {}));

test('varisa gore: hedefi kacirtan saat onerilmez, daha erken iyi saat bulunur', () => {
  // START ve sonrasi yagmurlu; 1,5 sa sonra cikan da 2 sa once cikan da yagmuru kacirir.
  const arriveBy = new Date(START + H);
  const found = suggest.suggestDeparture(makeTrip(rainAt(0, 1), { arriveBy }), NOW);
  assert.ok(found);
  assert.equal(found.departure.getTime(), START - 2 * H);
  assert.ok(found.departure.getTime() + H <= arriveBy.getTime());
  // Yalnizca sonrasi iyiyse oneri yok.
  const onlyLater = makeTrip(rainAt(-6, -5, -4, -3, -2, -1, 0, 1), { arriveBy });
  assert.equal(suggest.suggestDeparture(onlyLater, NOW), null);
});

test('varisa gore: zaten gec kalinmissa oneri yok', () => {
  const late = makeTrip(rainAt(0, 1), { arriveBy: new Date(START + H / 2), late: true });
  assert.equal(suggest.suggestDeparture(late, NOW), null);
});

test('oneri uygulaninca hedef varis ayni rota ve saat icin unutulmaz', () => {
  const place = (name: string) => ({ name, latitude: 1, longitude: 2 });
  const arriveBy = new Date(START + H);
  const request: TripRequest = { origin: place('A'), destination: place('B'), via: [], departure: START };
  const planned = makeTrip(forecast(), { arriveBy });
  const target = suggest.arrivalTarget({ ...request, departure: 1, arrival: 1 }, new Date(START), planned);
  // Yalnizca sonrasi iyi: hedef bilinmeseydi gec birakan bir saat onerilirdi.
  const trip = makeTrip(rainAt(-6, -5, -4, -3, -2, -1, 0, 1));
  assert.ok(suggest.suggestDeparture(trip, NOW));
  const kept = suggest.withArrivalTarget(trip, request, START, target);
  assert.deepEqual(kept.arriveBy, arriveBy);
  assert.equal(suggest.suggestDeparture(kept, NOW), null);
  // Secilen saat gecti, form kalkisi 15 dakika ileri aldi: hedef yine gecerli.
  const moved = { ...request, departure: START + H / 4 };
  assert.deepEqual(suggest.withArrivalTarget(trip, moved, START, target).arriveBy, arriveBy);
  // Baska secim, varis ya da "hemen" modu (null), baska rota: eski hedef uygulanmaz.
  assert.equal(suggest.withArrivalTarget(trip, request, START + H, target), trip);
  assert.equal(suggest.withArrivalTarget(trip, request, null, target), trip);
  assert.equal(suggest.withArrivalTarget(trip, { ...request, destination: place('C') }, START, target), trip);
  assert.equal(suggest.withArrivalTarget(trip, request, START, null), trip);
});

/**
 * START 07:00 sayilir, hedef varis 09:00. Varisa gore hesaplanan kalkis 07:10 (1 sa 50 dk surer);
 * gece sure 1 sa 30 dk oldugundan yalnizca varis - sure siniri 07:30'a (gercek varis 09:20) izin verir.
 * Hava 07:00'a kadar yagmurlu: 07:30 en iyi gorunur; sinir icinde en iyi ve en yakin saat 06:00.
 */
function nightSearch() {
  const hourly = rainAt(-6, -5, -4, -3, -2, -1, 0);
  const place = (name: string) => ({ name, latitude: 1, longitude: 2 });
  const request: TripRequest = { origin: place('A'), destination: place('B'), via: [], departure: START };
  const planned = makeTrip(hourly, { arriveBy: new Date(START + 2 * H) }, START + H / 6, 6600);
  /** Onerilen saat uygulandiktan sonraki arama: hedef saklanir, sure gece suresidir. */
  const after = (departure: number, target: suggest.ArrivalTarget | null) =>
    suggest.withArrivalTarget(makeTrip(hourly, {}, departure, 5400), request, departure, target);
  return { request, planned, after };
}

test('oneri uygulandiktan sonra ilk hesaplanan kalkistan gec saat onerilmez', () => {
  const { request, planned, after } = nightSearch();
  const applied = START - 2.5 * H; // 04:30
  const kept = after(applied, suggest.arrivalTarget(request, new Date(applied), planned));
  assert.equal(suggest.suggestDeparture(kept, NOW)?.departure.getTime(), START - H);
});

test('uygula, ara, uygula, ara: sinir son uygulanan degil ilk hesaplanan kalkistir', () => {
  const { request, planned, after } = nightSearch();
  const first = START - 1.5 * H; // 05:30
  const second = START - 2.5 * H; // 04:30
  const once = after(first, suggest.arrivalTarget(request, new Date(first), planned));
  const twice = after(second, suggest.arrivalTarget(request, new Date(second), once));
  // Uygulanan iki saatten de sonraki 06:00 hala onerilir, 07:30 onerilmez.
  assert.equal(suggest.suggestDeparture(twice, NOW)?.departure.getTime(), START - H);
  assert.deepEqual(twice.latestDeparture, planned.points[0].eta);
});

test('oneri yoksa: metin "secilen saat en iyisi" demez, varis modunda zamaninda varmayi soyler', () => {
  const clear = makeTrip(forecast());
  assert.equal(suggest.noSuggestionKey(clear), 'none');
  assert.equal(suggest.noSuggestionKey({ ...clear, arriveBy: new Date(START + H) }), 'noneArrive');
  assert.equal(STRINGS.en.planner.none, 'No departure with better weather found within 3 hours.');
  assert.equal(STRINGS.tr.planner.none, '3 saat içinde havası daha iyi bir kalkış bulunamadı.');
  for (const { code } of LANGUAGES) assert.match(STRINGS[code].planner.none, /3/, code);
});

test('eksik veri baska noktaya ya da baska degere kayarsa saat daha iyi sayilmaz', () => {
  // Secilen saat: ilk noktada hamle yok, ikincisi yagmurlu. 1 sa once cikinca eksik ikinci noktaya
  // gecer ve yagmur "kaybolur".
  const moving = forecast((h) => (h === 0 ? { gusts: null } : h >= 1 ? { rain: 3 } : {}));
  assert.equal(suggest.suggestDeparture(makeTrip(moving), START - H), null);
  // Secilen saat: firtina, kar verisi yok. Diger saatlerde eksik olan hamle: "dikkat" gorunur.
  const swapped = forecast((h) => (h === 0 || h === 1 ? { gusts: 80, snow: null } : { gusts: null, rain: 2 }));
  assert.equal(suggest.suggestDeparture(makeTrip(swapped), NOW), null);
});

test('eksik veri yuzunden daha iyi gorunen saat onerilmez', () => {
  // Secilen saat yagmurlu; diger butun saatlerde hamle verisi yok.
  const missing = forecast((h) => (h === 0 || h === 1 ? { rain: 3 } : { gusts: null }));
  assert.equal(suggest.suggestDeparture(makeTrip(missing), NOW), null);
  // Secilen saatte tehlike (firtina); digerlerinde hamle yok ve yagmur "dikkat" veriyor.
  const hidden = forecast((h) => (h === 0 || h === 1 ? { gusts: 80 } : { gusts: null, rain: 2 }));
  assert.equal(suggest.suggestDeparture(makeTrip(hidden), NOW), null);
  // Yakindaki eksik saat atlanir, uzaktaki tam veri onerilir.
  const farther = forecast((h) => (h === 0 || h === 1 ? { rain: 3 } : h > -2 ? { snow: null } : {}));
  assert.equal(suggest.suggestDeparture(makeTrip(farther), NOW)?.departure.getTime(), START - 3 * H);
});

const OSRM_LINE = { coordinates: [[29, 41], [32.8, 39.9]] };

function osrmAnswers(t: TestContext, distances?: number[]) {
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      code: 'Ok',
      routes: [{ distance: 1000, duration: 60, legs: [{ steps: [{ geometry: OSRM_LINE, distance: 1000, duration: 60 }] }] }],
      ...(distances && { waypoints: distances.map((distance) => ({ distance })) }),
    })
  );
  const stops = [41, 40, 39].map((latitude) => ({ latitude, longitude: 30 }));
  return () => fetchRoute(stops, new Date());
}

test('OSRM: yola 25 km uzak durak (ilk, ara, son) "yol yok" sayilir', async (t) => {
  for (const distances of [[5_534_803, 1, 1], [1, 25_001, 1], [1, 1, 139_000]]) {
    await assert.rejects(osrmAnswers(t, distances)(), { key: 'noRoad' }, distances.join());
  }
  for (const distances of [[25_000, 11_000, 0], undefined]) {
    assert.equal((await osrmAnswers(t, distances)()).source, 'osrm');
  }
});

/** Photon'un 2026-12-28 tarihli cevaplarindan kisaltilmis ornekler. */
function feature(
  properties: Record<string, string>,
  [longitude, latitude]: [number, number]
) {
  return { geometry: { coordinates: [longitude, latitude] }, properties };
}
const province = (name: string, at: [number, number]) =>
  feature({ type: 'state', osm_key: 'place', osm_value: 'province', name, country: 'Turkey' }, at);
const stop = (at: [number, number]) =>
  feature({ type: 'house', osm_key: 'railway', osm_value: 'stop', name: 'Manisa', street: '1513. Sokak', city: 'Manisa', country: 'Turkey' }, at);

async function search(t: TestContext, features: unknown[]) {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ features }));
  return searchPlaces('x', 'en');
}

test('arama: ayni adli sehir ilin onune gecer, il bolge olarak isaretlenir', async (t) => {
  const manisa = feature(
    { type: 'city', osm_key: 'place', osm_value: 'city', name: 'Manisa', state: 'Manisa', country: 'Turkey' },
    [27.4333969, 38.6125793]
  );
  const results = await search(t, [province('Manisa', [28.0565711, 38.8574402]), manisa, stop([27.4352585, 38.6213094])]);
  assert.deepEqual(results.map((r) => [r.place.latitude, r.region]), [
    [38.6125793, false],
    [38.8574402, true],
    [38.6213094, false],
  ]);
  // Secilen yere isaret tasinmaz.
  assert.deepEqual(Object.keys(results[1].place).sort(), ['latitude', 'longitude', 'name']);

  // Ingilizcede il "Izmir", sehir "İzmir"; sehir merkezi `district` turunde geliyor.
  const izmir = feature(
    { type: 'district', osm_key: 'place', osm_value: 'city', name: 'İzmir', city: 'Konak', state: 'Izmir', country: 'Turkey' },
    [27.128469, 38.4192537]
  );
  const other = feature({ type: 'other', name: 'Gulf of İzmir', country: 'Turkey' }, [26.78, 38.52]);
  const english = await search(t, [province('Izmir', [27.02997, 38.23166]), other, izmir, stop([27.4, 38.6])]);
  assert.deepEqual(english.map((r) => r.place.latitude), [38.4192537, 38.23166, 38.52, 38.6]);

  // Yalnizca il bulunduysa kalir.
  const only = await search(t, [province('Manisa', [28.05, 38.85])]);
  assert.deepEqual(only.map((r) => r.region), [true]);
});

test('arama: Ingilizce cevapta sehir "Aydin", il "Aydın" yazilir; yine ayni ad sayilir', async (t) => {
  // Alanlar canli cevaptaki gibi; sira, ilin once geldigi durum icin degistirildi.
  const village = feature(
    { type: 'district', osm_key: 'place', osm_value: 'village', name: 'Aydın', city: 'Kozan', state: 'Adana', country: 'Turkey' },
    [35.5963346, 37.4099223]
  );
  const city = feature(
    { type: 'district', osm_key: 'place', osm_value: 'city', name: 'Aydin', city: 'Efeler', state: 'Aydın', country: 'Turkey' },
    [27.8435878, 37.8483767]
  );
  const results = await search(t, [province('Aydın', [28.0676404, 37.7405798]), village, city]);
  assert.deepEqual(results.map((r) => [r.place.latitude, r.region]), [
    [37.8483767, false],
    [37.7405798, true],
    [37.4099223, false],
  ]);
});

test('arama: baska yerdeki ayni adli kasaba eyaletin onune gecmez', async (t) => {
  const state = (name: string, country: string, at: [number, number]) =>
    feature({ type: 'state', osm_key: 'place', osm_value: 'state', name, country }, at);
  const city = (osm_value: string, name: string, region: string, country: string, at: [number, number]) =>
    feature({ type: 'city', osm_key: 'place', osm_value, name, state: region, country }, at);
  const garden = feature(
    { type: 'other', osm_key: 'leisure', osm_value: 'garden', name: 'California', city: 'Barcelona', state: 'Catalonia', country: 'Spain' },
    [2.1578489, 41.3604588]
  );
  const cases = [
    [
      state('California', 'United States', [-118.755997, 36.7014631]),
      garden,
      city('town', 'California', 'Missouri', 'United States', [-92.5659635, 38.628683]),
    ],
    [
      state('Washington', 'United States', [-120.212613, 47.2868352]),
      city('city', 'Washington', 'District of Columbia', 'United States', [-77.0363849, 38.8950982]),
    ],
    // Ayni adli eyalet iki ulkede: sehrin eyalet adi tutsa da ulkesi tutmali.
    [state('Punjab', 'India', [75.4, 30.9]), city('city', 'Punjab', 'Punjab', 'Pakistan', [72.7, 31.2])],
  ];
  for (const features of cases) {
    const results = await search(t, features);
    assert.deepEqual(
      results.map((r) => r.place.latitude),
      features.map((f) => f.geometry.coordinates[1])
    );
    assert.equal(results[0].region, true);
  }
});

test('arama: 1 km icindeki ayni metinli satirlar bir kez gorunur', async (t) => {
  const results = await search(t, [
    stop([27.4352585, 38.6213094]),
    stop([27.4352436, 38.6213955]),
    stop([27.4352146, 38.6213576]),
    stop([27.4352585, 38.64]), // ayni metin, yaklasik 2 km uzakta
  ]);
  assert.deepEqual(results.map((r) => r.place.latitude), [38.6213094, 38.64]);
});

const CLEAR: Weather = {
  code: 0, isDay: true, temperature: 20, precipitation: 0,
  precipitationProbability: 0, snowfall: 0, gusts: 10, visibility: 20000,
};
const at = (hour: Hour) => weatherAt(forecast(() => hour), new Date(START))!;

test('eksik yagis, kar ya da hamle "good" sayilmaz; bilinen tehlike korunur', () => {
  for (const hour of [{ rain: null }, { snow: null }, { gusts: null }]) {
    assert.equal(severityOf(at(hour)), 'unknown', JSON.stringify(hour));
  }
  assert.equal(at({ rain: null }).precipitation, null);
  assert.equal(at({ snow: null }).snowfall, null);
  assert.equal(at({ gusts: null }).gusts, null);
  assert.equal(severityOf(at({ gusts: null, rain: 2 })), 'caution');
  assert.equal(severityOf(at({ rain: null, gusts: 80 })), 'danger');
  assert.equal(severityOf(at({ gusts: null, snow: 2 })), 'danger');
  assert.equal(severityOf(CLEAR), 'good');
  assert.equal(severityOf({ ...CLEAR, gusts: 55 }), 'caution');
});

test('eksik veri ayrintida, ozette, paylasimda ve widget\'ta soylenir', () => {
  const t = STRINGS.en;
  const trip = makeTrip(forecast(() => ({ rain: null, snow: null, gusts: null })));
  const text = details(trip.points[0], t);
  assert.equal(text, 'incomplete data · 0% chance');
  assert.equal(summarize(trip.points, t), 'Incomplete forecast for 2 points');

  const outOfRange: TripPoint = { ...trip.points[1], weather: null, severity: 'unknown' };
  assert.equal(
    summarize([trip.points[0], outOfRange], t),
    'Incomplete forecast for 1 point, No forecast for 1 point'
  );

  const place = { name: 'A', latitude: 0, longitude: 0 };
  const message = shareMessage({ origin: place, destination: place, via: [], departure: START }, trip, t);
  assert.ok(message.includes(text));
  assert.ok(!message.includes(t.result.allGood));
  assert.ok(!message.includes('🟢'));

  const [now] = widgetTimeline(trip.points, 'A → B', t, new Date(NOW));
  assert.equal(now.props.status, t.widget.missing);
  assert.equal(now.props.severity, 'unknown');
});

test('tahmin uyarilari: tr ve en metinleri belirtildigi gibi, alti dilde de var', () => {
  assert.equal(STRINGS.en.result.notice, 'Forecasts can be wrong. Check official weather and road warnings before you leave.');
  assert.equal(STRINGS.tr.result.notice, 'Tahminler yanılabilir. Yola çıkmadan önce resmî hava ve yol uyarılarına bakın.');
  assert.equal(STRINGS.en.widget.allGood, 'No significant weather');
  assert.equal(STRINGS.tr.widget.allGood, 'Önemli hava olayı yok');
  const read = (code: keyof typeof STRINGS) => STRINGS[code].tutorial.steps.find((s) => s.icon === '🟢')!.body;
  assert.match(read('en'), /ice, accidents or closed roads.*while driving/);
  assert.match(read('tr'), /buzlanmayı, kazaları ya da kapalı yolları.*Sürüş sırasında/);
  const added = { es: /hielo.*conduces/, fr: /verglas.*conduisant/, hi: /दुर्घटना.*गाड़ी चलाते/, zh: /结冰.*驾驶/ };
  for (const [code, pattern] of Object.entries(added)) assert.match(read(code as keyof typeof added), pattern, code);

  for (const { code } of LANGUAGES) {
    const t = STRINGS[code];
    for (const text of [t.form.region, t.result.notice, t.result.partialData, t.planner.noneArrive]) {
      assert.ok(text, code);
      if (code !== 'en') assert.ok(!Object.values(STRINGS.en.result).includes(text), code);
    }
    assert.ok(t.result.partial(5).includes('5'), code);
    if (code !== 'en') assert.notEqual(t.widget.allGood, STRINGS.en.widget.allGood, code);
  }
});

type Node = { children: unknown[] };
type Layout = (props: unknown, environment: unknown) => Node;

const WIDGET_GLOBALS = [
  'Column', 'Row', 'Spacer', 'Text', 'VStack', 'HStack', 'fillMaxSize', 'background', 'paddingAll', 'width',
  'height', 'containerBackground', 'font', 'foregroundStyle', 'frame', 'lineLimit', 'minimumScaleFactor', 'PlatformColor',
];
const h = (_tag: unknown, _props: unknown, ...children: unknown[]): Node => ({ children });
const texts = (node: unknown): string[] =>
  typeof node === 'string'
    ? [node]
    : Array.isArray(node)
      ? node.flatMap(texts)
      : node && typeof node === 'object'
        ? texts((node as Node).children)
        : [];

/**
 * Widget dosyasini derlemedeki iki kisitla calistirir: bos durum yalnizca goreli yoldan gelir
 * (`@/` bos modul olur) ve cizen fonksiyon dosyadaki hicbir sabiti goremez.
 */
function loadWidget(platform: 'android' | 'ios') {
  const ts = createRequire(import.meta.url)('typescript') as typeof import('typescript');
  const source = readFileSync(new URL(`../src/widgets/trip-widget.${platform}.tsx`, import.meta.url), 'utf8');
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, jsxFactory: 'h' },
  }).outputText;
  const from = /import\s*\{[^}]*\bEMPTY_WIDGET\b[^}]*\}\s*from\s*'([^']+)'/.exec(code)![1];
  const body = code.replace(/^import[\s\S]*?from\s*'[^']+';/gm, '').replace('export default', 'return');
  const widget = new Function('createWidget', 'EMPTY_WIDGET', body)(
    (_name: string, layout: Layout, initial: unknown) => ({ layout, initial }),
    from.startsWith('.') ? EMPTY_WIDGET : undefined
  ) as { layout: Layout; initial: unknown };
  const isolated = new Function('h', ...WIDGET_GLOBALS, `return (${widget.layout.toString()})`)(
    h,
    ...WIDGET_GLOBALS.map(() => () => null)
  ) as Layout;
  return { initial: widget.initial, render: (props: unknown) => texts(isolated(props, {})) };
}

test('widget: bos durum derlemeye gomulur (Android ve iOS)', () => {
  for (const platform of ['android', 'ios'] as const) {
    assert.deepEqual(loadWidget(platform).initial, EMPTY_WIDGET, platform);
  }
});

test('widget: veri gelmese de bos durumu cizer', () => {
  for (const platform of ['android', 'ios'] as const) {
    const { render } = loadWidget(platform);
    const empty = render(EMPTY_WIDGET);
    assert.deepEqual(empty, ['HavaTakip', 'Bir yolculuk planlayın\nPlan a trip'], platform);
    for (const missing of [undefined, null, {}]) assert.deepEqual(render(missing), empty, platform);
    const planned = render({ ...EMPTY_WIDGET, title: 'A → B', rows: [] });
    assert.equal(planned[0], 'A → B', platform);
  }
});
