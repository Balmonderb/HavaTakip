import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Trip, TripPoint, TripRequest } from '../src/lib/trip.ts';
import type { Weather } from '../src/lib/weather.ts';

/**
 * `expected` 67e5089 surumunun kodundan uretildi, elle ya da bugunku kodla yenilenmez: paylasilan
 * metin, ozet ve widget icerigi tema calismasindan once ne ise o kalmalidir.
 */
type SavedTrip = {
  now: string;
  origin: string;
  destination: string;
  distance: number;
  duration: number;
  arriveBy?: string;
  late?: boolean;
  points: { eta: string; distance: number; weather: Weather | null }[];
};
type Expected = { share: string; summary: string; widget: unknown };
const fixture = JSON.parse(readFileSync(new URL('./fixtures/expected-texts.json', import.meta.url), 'utf8')) as {
  timeZone: string;
  trips: Record<string, SavedTrip>;
  expected: Record<'tr' | 'en' | 'es', Record<string, Expected>>;
};

// node --test her dosyayi ayri surecte calistirir; moduller saat dilimi ayarlandiktan sonra yuklenir.
process.env.TZ = fixture.timeZone;
const { STRINGS } = await import('../src/lib/strings.ts');
const { severityOf } = await import('../src/lib/weather.ts');
const { shareMessage, summarize, tripTitle } = await import('../src/lib/trip-text.ts');
const { widgetTimeline } = await import('../src/lib/widget-data.ts');

const LANGUAGES = ['tr', 'en', 'es'] as const;
const place = (name: string) => ({ name, latitude: 0, longitude: 0 });

function load(saved: SavedTrip): { request: TripRequest; trip: Trip; now: Date } {
  const points: TripPoint[] = saved.points.map((point) => ({
    latitude: 0,
    longitude: 0,
    path: [],
    eta: new Date(point.eta),
    distance: point.distance,
    weather: point.weather,
    severity: severityOf(point.weather),
  }));
  return {
    request: {
      origin: place(saved.origin),
      destination: place(saved.destination),
      via: [],
      departure: points[0].eta.getTime(),
    },
    trip: {
      points,
      distance: saved.distance,
      duration: saved.duration,
      source: 'osrm',
      ...(saved.arriveBy && { arriveBy: new Date(saved.arriveBy), late: saved.late }),
    },
    now: new Date(saved.now),
  };
}

/** Kayitli her yolculugu uc dilde dener; `actual` bugunku kodun sonucudur. */
function compare(key: keyof Expected, actual: (saved: SavedTrip, language: (typeof LANGUAGES)[number]) => unknown) {
  for (const language of LANGUAGES) {
    assert.deepEqual(Object.keys(fixture.expected[language]), Object.keys(fixture.trips), language);
    for (const [name, saved] of Object.entries(fixture.trips)) {
      assert.deepEqual(actual(saved, language), fixture.expected[language][name][key], `${language} ${name}`);
    }
  }
}

test('kayitli yolculuklar her onem derecesini, eksik tahmini, ertesi gunu ve varisa gore plani icerir', () => {
  const trips = Object.values(fixture.trips);
  const points = trips.flatMap((saved) => load(saved).trip.points);
  for (const severity of ['good', 'caution', 'danger', 'unknown']) {
    assert.ok(points.some((point) => point.severity === severity), severity);
  }
  assert.ok(points.some((point) => point.severity === 'unknown' && point.weather), 'eksik tahmin');
  assert.ok(points.some((point) => !point.weather), 'tahmin yok');
  assert.ok(trips.some(({ points: p }) => new Date(p[0].eta).getDate() !== new Date(p[p.length - 1].eta).getDate()));
  for (const late of [true, false]) assert.ok(trips.some((saved) => saved.arriveBy && saved.late === late));
});

test('paylasilan metin 67e5089 ile birebir ayni', () => {
  compare('share', (saved, language) => {
    const { request, trip } = load(saved);
    return shareMessage(request, trip, STRINGS[language]);
  });
});

test('ozet metni 67e5089 ile birebir ayni', () => {
  compare('summary', (saved, language) => summarize(load(saved).trip.points, STRINGS[language]));
});

test('widget icerigi (kalkis ve tahmin tarihleri dahil) 67e5089 ile birebir ayni', () => {
  compare('widget', (saved, language) => {
    const { request, trip, now } = load(saved);
    return JSON.parse(JSON.stringify(widgetTimeline(trip.points, tripTitle(request), STRINGS[language], now)));
  });
});
