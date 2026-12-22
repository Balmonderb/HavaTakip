import assert from 'node:assert/strict';
import { test } from 'node:test';

// Anahtar modul yuklenirken okundugu icin once tanimlanir.
process.env.EXPO_PUBLIC_GOOGLE_ROUTES_API_KEY = 'test-key';
const { clearRouteCache, fetchRoute, fetchRouteCached, peekRoute, setAppleRouter, supportedAvoid } = await import(
  '../src/lib/routing.ts'
);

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
  assert.deepEqual(body.routeModifiers, { avoidTolls: false, avoidHighways: false, avoidFerries: false });
});

test('Google: adla gelen duragi adiyla arar, kacinma tercihlerini iletir', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ routes: [{ distanceMeters: 1, duration: '60s', legs: [{ steps: [] }] }] })
  );
  const stops = [STOPS[0], { ...STOPS[1], query: 'Bodrum, Muğla' }, STOPS[2]];
  await fetchRoute(stops, new Date(), ['tolls', 'ferries']);
  const [, init] = fetch.mock.calls[0].arguments as unknown as [string, RequestInit];
  const body = JSON.parse(String(init.body));
  assert.deepEqual(body.intermediates, [{ address: 'Bodrum, Muğla', via: true }]);
  assert.deepEqual(body.origin, { location: { latLng: STOPS[0] } });
  assert.deepEqual(body.routeModifiers, { avoidTolls: true, avoidHighways: false, avoidFerries: true });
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

test('once Apple Haritalar, o olmazsa Google, o da olmazsa OSRM kullanilir', async (t) => {
  t.mock.method(console, 'warn', () => {});
  let googleFails = false;
  const fetch = t.mock.method(globalThis, 'fetch', async (url: string) =>
    url.includes('googleapis')
      ? googleFails
        ? new Response('', { status: 403 })
        : Response.json({ routes: [{ distanceMeters: 1, duration: '60s', legs: [{ steps: [] }] }] })
      : Response.json({
          code: 'Ok',
          routes: [{ distance: 1000, duration: 60, legs: [{ steps: [{ geometry: LINE, distance: 1000, duration: 60 }] }] }],
        })
  );
  const calls: unknown[][] = [];
  setAppleRouter({
    route: async (...args) => {
      calls.push(args);
      return { distance: 450000, duration: 18000, steps: [{ points: [[41, 29], [39.9, 32.8]], distance: 450000, duration: 18000 }] };
    },
  });
  try {
    // Apple calisiyorsa ucretli Google'a hic istek atilmaz.
    const stops = [STOPS[0], { ...STOPS[1], query: 'Bodrum' }, STOPS[2]];
    const departure = new Date(2030, 0, 1, 9);
    const route = await fetchRoute(stops, departure, ['tolls', 'ferries']);
    assert.equal(route.source, 'apple');
    assert.equal(fetch.mock.callCount(), 0);
    assert.deepEqual(route.steps[0].points[1], { latitude: 39.9, longitude: 32.8 });
    assert.deepEqual(calls[0], [
      [STOPS[0], { ...STOPS[1], query: 'Bodrum' }, STOPS[2]].map((stop) => ({ query: undefined, ...stop })),
      { departure: departure.getTime(), avoidTolls: true, avoidHighways: false },
    ]);
    // Apple Haritalar ilk servis: onun uygulayabildigi tercihler.
    assert.deepEqual(supportedAvoid(), ['tolls', 'highways']);

    setAppleRouter({ route: async () => Promise.reject(new Error('MKError')) });
    assert.equal((await fetchRoute(STOPS, new Date())).source, 'google');
    googleFails = true;
    assert.equal((await fetchRoute(STOPS, new Date())).source, 'osrm');
  } finally {
    setAppleRouter(null);
  }
  assert.deepEqual(supportedAvoid(), ['tolls', 'highways', 'ferries']);
});

test('paylasilan rota onbellegi ayni rota ve saati bir kez sorar', async (t) => {
  clearRouteCache();
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ routes: [{ distanceMeters: 1, duration: '60s', legs: [{ steps: [] }] }] })
  );
  const departure = new Date(Date.now() + 3_600_000);
  const first = await fetchRouteCached(STOPS, departure);
  assert.equal(await fetchRouteCached(STOPS, departure), first);
  assert.equal(fetch.mock.callCount(), 1);
  // Baska saat, baska kacinma: yeniden sorulur.
  await fetchRouteCached(STOPS, new Date(departure.getTime() + 900_000));
  await fetchRouteCached(STOPS, departure, ['tolls']);
  assert.equal(fetch.mock.callCount(), 3);
  clearRouteCache();
});

test('ayni rota ve saat icin suren istege katilinir, hata saklanmaz', async (t) => {
  clearRouteCache();
  t.mock.method(console, 'warn', () => {});
  let fail = true;
  const fetch = t.mock.method(globalThis, 'fetch', async (url: string) => {
    // Bekleyen istek: ikinci cagri bu bitmeden gelir.
    await new Promise((resolve) => setTimeout(resolve, 10));
    if (fail) throw new Error('network');
    return url.includes('googleapis')
      ? Response.json({ routes: [{ distanceMeters: 1, duration: '60s', legs: [{ steps: [] }] }] })
      : new Response('', { status: 500 });
  });
  const departure = new Date(Date.now() + 3_600_000);

  // Hata: iki cagri da ayni (tek) istegi bekler ve ayni hatayi alir; Google + OSRM = 2 fetch.
  const failed = await Promise.allSettled([fetchRouteCached(STOPS, departure), fetchRouteCached(STOPS, departure)]);
  assert.deepEqual(failed.map((result) => result.status), ['rejected', 'rejected']);
  assert.equal(fetch.mock.callCount(), 2);

  // Hata saklanmadi: sonraki cagri yeniden sorar; esit anda gelen iki cagri tek istek atar.
  fail = false;
  const [a, b] = await Promise.all([fetchRouteCached(STOPS, departure), fetchRouteCached(STOPS, departure, [])]);
  assert.equal(a, b);
  assert.equal(fetch.mock.callCount(), 3);
  // Bitti ve onbellege yazildi.
  assert.equal(await fetchRouteCached(STOPS, departure), a);
  assert.equal(fetch.mock.callCount(), 3);
  clearRouteCache();
});

test('onbellek istek surerken bosaltilirsa geciken sonuc yazilmaz', async (t) => {
  clearRouteCache();
  const finish: (() => void)[] = [];
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    await new Promise<void>((resolve) => finish.push(resolve));
    return Response.json({ routes: [{ distanceMeters: 1, duration: '60s', legs: [{ steps: [] }] }] });
  });
  const departure = new Date(Date.now() + 3_600_000);

  const late = fetchRouteCached(STOPS, departure);
  clearRouteCache();
  finish[0]();
  await late;
  assert.equal(peekRoute(STOPS, departure), undefined);

  // Sonraki cagri yeniden sorar, onun sonucu yazilir.
  const next = fetchRouteCached(STOPS, departure);
  assert.equal(fetch.mock.callCount(), 2);
  finish[1]();
  const route = await next;
  assert.equal(peekRoute(STOPS, departure), route);
  clearRouteCache();
});

const OSRM_OK = {
  code: 'Ok',
  routes: [{ distance: 1000, duration: 60, legs: [{ steps: [{ geometry: LINE, distance: 1000, duration: 60 }] }] }],
};

test('Apple olmazsa Google sonucu 30 dk onbellekte kalir', async (t) => {
  clearRouteCache();
  t.mock.method(console, 'warn', () => {});
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2030, 0, 1, 8).getTime() });
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ routes: [{ distanceMeters: 1, duration: '60s', legs: [{ steps: [] }] }] })
  );
  let apple = 0;
  setAppleRouter({ route: async () => (apple++, Promise.reject(new Error('MKError'))) });
  try {
    const departure = new Date(2030, 0, 1, 9);
    assert.equal((await fetchRouteCached(STOPS, departure)).source, 'google');
    t.mock.timers.tick(29 * 60_000);
    await fetchRouteCached(STOPS, departure);
    assert.deepEqual([apple, fetch.mock.callCount()], [1, 1]);
    t.mock.timers.tick(2 * 60_000);
    await fetchRouteCached(STOPS, departure);
    assert.deepEqual([apple, fetch.mock.callCount()], [2, 2]);
  } finally {
    setAppleRouter(null);
    clearRouteCache();
  }
});

test('Apple ve Google olmazsa OSRM yedegi yalnizca o saat icin 5 dk tutulur', async (t) => {
  clearRouteCache();
  t.mock.method(console, 'warn', () => {});
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2030, 0, 1, 8).getTime() });
  const fetch = t.mock.method(globalThis, 'fetch', async (url: string) =>
    url.includes('googleapis') ? new Response('', { status: 500 }) : Response.json(OSRM_OK)
  );
  setAppleRouter({ route: async () => Promise.reject(new Error('MKError')) });
  const osrmCalls = () => fetch.mock.calls.filter((call) => !String(call.arguments[0]).includes('googleapis')).length;
  try {
    const departure = new Date(2030, 0, 1, 9);
    assert.equal((await fetchRouteCached(STOPS, departure)).source, 'osrm');
    assert.equal(osrmCalls(), 1);
    t.mock.timers.tick(4 * 60_000);
    await fetchRouteCached(STOPS, departure);
    assert.equal(osrmCalls(), 1);
    // Baska saat: OSRM sonucu saatten bagimsiz olsa da yedek oldugu icin yeniden sorulur.
    await fetchRouteCached(STOPS, new Date(departure.getTime() + 900_000));
    assert.equal(osrmCalls(), 2);
    t.mock.timers.tick(2 * 60_000);
    await fetchRouteCached(STOPS, departure);
    assert.equal(osrmCalls(), 3);
  } finally {
    setAppleRouter(null);
    clearRouteCache();
  }
});
