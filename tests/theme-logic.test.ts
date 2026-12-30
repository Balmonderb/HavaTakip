import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mapSign, markerLayer } from '../src/lib/markers.ts';
import { searchTarget, splitPlaceName, type PlaceField } from '../src/lib/places.ts';
import { LANGUAGES, STRINGS } from '../src/lib/strings.ts';
import type { Trip, TripPoint } from '../src/lib/trip.ts';
import { spokenPoint, spokenWeather, tripStats } from '../src/lib/trip-text.ts';
import { describe, severityOf, weatherIcon, type Weather } from '../src/lib/weather.ts';

const CLEAR: Weather = {
  code: 0, isDay: true, temperature: 20.4, precipitation: 0,
  precipitationProbability: 0, snowfall: 0, gusts: 10, visibility: 20000,
};
const point = (weather: Weather | null, eta = new Date(2026, 11, 13, 9, 5), distance = 30_400): TripPoint => ({
  latitude: 0, longitude: 0, path: [], eta, distance, weather, severity: severityOf(weather),
});
const tripBetween = (start: Date, end: Date): Trip => ({
  points: [point(CLEAR, start, 0), point(CLEAR, end, 450_000)],
  distance: 450_000,
  duration: (end.getTime() - start.getTime()) / 1000,
  source: 'osrm',
});

test('hava simgesi describe ile ayni durumu gosterir, 19 simgenin hepsi kullanilir', () => {
  const used = new Set([weatherIcon(null)]);
  assert.equal(weatherIcon(null), 'none');
  for (let code = 0; code <= 99; code++) {
    for (const isDay of [true, false]) {
      const weather = { ...CLEAR, code, isDay };
      const icon = weatherIcon(weather);
      assert.equal(icon.replace(/Night$/, ''), describe(weather).text, `${code} ${isDay}`);
      used.add(icon);
    }
  }
  assert.equal(used.size, 19);
});

test('acik, az bulutlu ve parcali bulutlu havanin gece simgesi vardir, digerlerinin yoktur', () => {
  const icons = (code: number) => [true, false].map((isDay) => weatherIcon({ ...CLEAR, code, isDay }));
  assert.deepEqual(icons(0), ['clear', 'clearNight']);
  assert.deepEqual(icons(1), ['mostlyClear', 'mostlyClearNight']);
  assert.deepEqual(icons(2), ['partlyCloudy', 'partlyCloudyNight']);
  for (let code = 3; code <= 99; code++) assert.equal(...(icons(code) as [string, string]), String(code));
});

test('harita etiketi sirasi: iyi, tahmin yok ya da eksik, dikkat, tehlike, en ustte secili', () => {
  const severities = ['good', 'unknown', 'caution', 'danger'] as const;
  assert.deepEqual(severities.map((severity) => markerLayer(severity, false)), [1, 2, 3, 4]);
  for (const severity of severities) assert.equal(markerLayer(severity, true), 5);
});

test('harita isareti: dikkat ucgen, tehlike sekizgen, eksik tahmin "?", iyi ve tahminsiz bos', () => {
  const incomplete = { precipitation: null, snowfall: null, gusts: null };
  assert.equal(mapSign(point(CLEAR)), null);
  assert.equal(mapSign(point({ ...CLEAR, code: 63 })), 'warn');
  assert.equal(mapSign(point({ ...CLEAR, code: 95 })), 'stop');
  assert.equal(mapSign(point(null)), null);
  assert.equal(mapSign(point({ ...CLEAR, ...incomplete })), '?');
  // Eksik veri, bilinen bir uyarinin isaretini degistirmez.
  assert.equal(mapSign(point({ ...CLEAR, ...incomplete, code: 63 })), 'warn');
  assert.equal(mapSign(point({ ...CLEAR, ...incomplete, code: 95 })), 'stop');
});

test('sonuc kutulari: varis ayni gunse yalniz saat, baska gunse gun adiyla', () => {
  const sameDay = tripBetween(new Date(2026, 11, 13, 9, 0), new Date(2026, 11, 13, 14, 15));
  const nextDay = tripBetween(new Date(2026, 11, 13, 22, 30), new Date(2026, 11, 14, 2, 15));
  assert.deepEqual(tripStats(sameDay, STRINGS.tr), {
    departs: 'Paz 13 Ara 09:00 kalkış', duration: '5 sa 15 dk', distance: '450 km', arrival: '14:15',
  });
  assert.equal(tripStats(sameDay, STRINGS.en).departs, 'Departs Sun 13 Dec 09:00');
  assert.equal(tripStats(sameDay, STRINGS.es).departs, 'Salida: dom 13 dic 09:00');
  assert.equal(tripStats(nextDay, STRINGS.tr).arrival, 'Pzt 02:15');
  assert.equal(tripStats(nextDay, STRINGS.en).arrival, 'Mon 02:15');
  assert.equal(tripStats(nextDay, STRINGS.es).arrival, 'lun 02:15');
});

test('ekran okuyucu onem derecesini hava ile birlikte soyler', () => {
  const danger = point({ ...CLEAR, code: 95, gusts: 82.6, precipitation: 6.5, precipitationProbability: 90 });
  assert.equal(spokenWeather(danger, STRINGS.tr), 'Tehlike, 20°, Gök gürültülü fırtına');
  assert.equal(
    spokenPoint(danger, STRINGS.en),
    '09:05, 30 km, Danger, 20°, Thunderstorm, 6.5 mm precipitation, 90% chance, gusts 83 km/h'
  );
  assert.equal(spokenWeather(point({ ...CLEAR, code: 63 }), STRINGS.es), 'Precaución, 20°, Lluvia');
  assert.equal(spokenWeather(point(CLEAR), STRINGS.en), 'Good, 20°, Clear');
});

test('ekran okuyucu eksik tahmini bir kez soyler; tahmin yoksa derece ve sicaklik uydurmaz', () => {
  for (const { code } of LANGUAGES) {
    const t = STRINGS[code];
    const cases = [
      { ...CLEAR, precipitation: null },
      { ...CLEAR, code: 63, gusts: null },
      { ...CLEAR, code: 95, snowfall: null },
    ];
    for (const weather of cases) {
      for (const spoken of [spokenWeather(point(weather), t), spokenPoint(point(weather), t)]) {
        assert.equal(spoken.split(t.result.partialData).length - 1, 1, spoken);
      }
    }
    assert.ok(!spokenPoint(point(CLEAR), t).includes(t.result.partialData), code);
    assert.equal(spokenWeather(point(null), t), t.weather.none);
    assert.equal(spokenPoint(point(null), t), `09:05, 30 km, ${t.weather.none}, ${t.result.outOfRange}`);
  }
});

test('yer adi ilk virgulden ikiye ayrilir', () => {
  assert.deepEqual(splitPlaceName('Kadıköy, İstanbul, Türkiye'), { title: 'Kadıköy', detail: 'İstanbul, Türkiye' });
  assert.deepEqual(splitPlaceName('Ankara'), { title: 'Ankara', detail: '' });
});

test('arama sonuclari son yazilan alani izler, orada yer secilince bos kalan alana gecer', () => {
  const typed: PlaceField = { text: 'Kad', place: null };
  const picked: PlaceField = { text: 'Ankara', place: { name: 'Ankara', latitude: 39.9, longitude: 32.8 } };
  assert.equal(searchTarget('origin', typed, typed), 'origin');
  assert.equal(searchTarget('destination', typed, typed), 'destination');
  assert.equal(searchTarget('destination', typed, picked), 'origin');
  assert.equal(searchTarget('origin', picked, typed), 'destination');
  assert.equal(searchTarget('origin', typed, picked), 'origin');
  assert.equal(searchTarget('origin', picked, picked), 'origin');
  assert.equal(searchTarget('destination', picked, picked), 'destination');
});

test('tema metinleri her dilde dolu', () => {
  for (const { code } of LANGUAGES) {
    const { result, planner } = STRINGS[code];
    const texts = [
      result.duration, result.distance, result.arrival, planner.suggestHelp, ...Object.values(result.severity),
    ];
    for (const text of texts) assert.ok(text.trim(), code);
    assert.ok(result.departs('09:00').includes('09:00'), code);
  }
});
