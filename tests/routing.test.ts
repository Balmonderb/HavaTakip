import assert from 'node:assert/strict';
import { test } from 'node:test';

// Anahtar modul yuklenirken okundugu icin once tanimlanir.
process.env.EXPO_PUBLIC_GOOGLE_ROUTES_API_KEY = 'test-key';
const { fetchRoute } = await import('../src/lib/routing.ts');

const STOPS = [
  { latitude: 41, longitude: 29 },
  { latitude: 40.7, longitude: 30.1 },
  { latitude: 39.9, longitude: 32.8 },
];
const LINE = { type: 'LineString', coordinates: [[29, 41], [32.8, 39.9]] };

test('Google rotasini ister ve cevirir', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      routes: [
        {
          distanceMeters: 450000,
          duration: '18000s',
          legs: [{ steps: [{ distanceMeters: 450000, staticDuration: '16000s', polyline: { geoJsonLinestring: LINE } }] }],
        },
      ],
    })
  );
  const departure = new Date(Date.now() + 3_600_000);
  const route = await fetchRoute(STOPS, departure);
  assert.equal(route.source, 'google');
  assert.equal(route.duration, 18000);
  assert.deepEqual(route.steps[0].points[1], { latitude: 39.9, longitude: 32.8 });

  const [, init] = fetch.mock.calls[0].arguments as unknown as [string, RequestInit];
  const body = JSON.parse(String(init.body));
  assert.equal(body.departureTime, departure.toISOString());
  assert.deepEqual(body.intermediates, [{ location: { latLng: STOPS[1] }, via: true }]);
});

test('Google basarisizsa OSRM kullanir', async (t) => {
  t.mock.method(console, 'warn', () => {});
  t.mock.method(globalThis, 'fetch', async (url: string) =>
    url.includes('googleapis')
      ? new Response('', { status: 403 })
      : Response.json({
          code: 'Ok',
          routes: [{ distance: 1000, duration: 60, legs: [{ steps: [{ geometry: LINE, distance: 1000, duration: 60 }] }] }],
        })
  );
  assert.equal((await fetchRoute(STOPS, new Date())).source, 'osrm');
});
