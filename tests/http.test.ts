import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { parseFeedbackForm, sendFeedback } from '../src/lib/feedback.ts';
import { request, setUserAgent, userAgentFor } from '../src/lib/http.ts';
import { readSharedRoute } from '../src/lib/maps-link.ts';
import { searchPlaces } from '../src/lib/places.ts';
import { fetchHourly } from '../src/lib/weather.ts';

// Anahtar modul yuklenirken okundugu icin once tanimlanir.
process.env.EXPO_PUBLIC_GOOGLE_ROUTES_API_KEY = 'test-key';
const { fetchRoute } = await import('../src/lib/routing.ts');

afterEach(() => setUserAgent(null));

const STOPS = [{ latitude: 41, longitude: 29 }, { latitude: 39.9, longitude: 32.8 }];
const LINE = { type: 'LineString', coordinates: [[29, 41], [32.8, 39.9]] };
const DIR = 'https://www.google.com/maps/dir/Izmir/Ankara/';

test('her servise giden istek uygulamanin kimligini tasir, cerezsiz ve onbelleksizdir, kendi basliklari, yontemi ve govdesi degismez', async (t) => {
  t.mock.method(console, 'warn', () => {});
  let googleFails = false;
  const calls: { url: string; init: RequestInit }[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    switch (new URL(url).hostname) {
      case 'photon.komoot.io':
        return Response.json({ features: [] });
      case 'routes.googleapis.com':
        return googleFails
          ? new Response('', { status: 403 })
          : Response.json({ routes: [{ distanceMeters: 1, duration: '60s', legs: [{ steps: [] }] }] });
      case 'router.project-osrm.org':
        return Response.json({
          code: 'Ok',
          routes: [{ distance: 1, duration: 60, legs: [{ steps: [{ geometry: LINE, distance: 1, duration: 60 }] }] }],
        });
      case 'api.open-meteo.com':
        return Response.json({ hourly: {} });
      case 'maps.app.goo.gl':
        return Object.defineProperty(new Response(''), 'url', { value: DIR });
      default:
        return new Response('ok');
    }
  });
  /** Isi yapar ve o servise giden tek istegi verir. */
  const sent = async (host: string, work: () => Promise<unknown>) => {
    calls.length = 0;
    await work();
    const matching = calls.filter(({ url }) => new URL(url).hostname === host);
    assert.equal(matching.length, 1, host);
    const { init } = matching[0];
    const { method, body, credentials } = init;
    return { method, body, credentials, headers: Object.fromEntries(new Headers(init.headers)) };
  };
  // Telefonda `cache` secenegi yok sayildigi icin onbellegi kapatan sey basliktir.
  const appHeaders = { 'user-agent': 'HavaTakip/1.0.0', 'cache-control': 'no-store' };
  const plainGet = { method: undefined, body: undefined, credentials: 'omit', headers: appHeaders };
  setUserAgent(userAgentFor('1.0.0'));

  assert.deepEqual(await sent('photon.komoot.io', () => searchPlaces('Ankara', 'tr')), plainGet);
  assert.deepEqual(await sent('api.open-meteo.com', () => fetchHourly(STOPS, Date.now(), Date.now())), plainGet);
  assert.deepEqual(await sent('maps.app.goo.gl', () => readSharedRoute('https://maps.app.goo.gl/x')), plainGet);

  const google = await sent('routes.googleapis.com', () => fetchRoute(STOPS, new Date()));
  assert.equal(google.method, 'POST');
  assert.equal(google.credentials, 'omit');
  assert.deepEqual(JSON.parse(String(google.body)).origin, { location: { latLng: STOPS[0] } });
  const { 'x-goog-fieldmask': fields, ...googleHeaders } = google.headers;
  assert.deepEqual(googleHeaders, { ...appHeaders, 'content-type': 'application/json', 'x-goog-api-key': 'test-key' });
  assert.match(fields, /^routes\.distanceMeters,routes\.duration,/);

  googleFails = true;
  assert.deepEqual(await sent('router.project-osrm.org', () => fetchRoute(STOPS, new Date())), plainGet);

  const form = parseFeedbackForm(
    'https://docs.google.com/forms/d/e/abc/viewform?entry.1=MESSAGE&entry.2=TYPE&entry.3=VERSION&entry.4=DATE'
  );
  const feedback = { message: 'Merhaba', type: 'bug', version: '1.0.0', date: '2026-12-25' } as const;
  assert.deepEqual(await sent('docs.google.com', () => sendFeedback(form!, feedback)), {
    method: 'POST',
    body: 'entry.1=Merhaba&entry.2=bug&entry.3=1.0.0&entry.4=2026-12-25',
    credentials: 'omit',
    headers: { ...appHeaders, 'content-type': 'application/x-www-form-urlencoded' },
  });
});

test('surum bilinmiyorsa kimlik yalnizca uygulama adidir', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async (_url: string, _init?: RequestInit) => new Response('ok'));
  for (const version of [undefined, null, '']) {
    setUserAgent(userAgentFor(version));
    await request('https://example.com/');
    const init = fetch.mock.calls.at(-1)!.arguments[1]!;
    assert.equal(new Headers(init.headers).get('User-Agent'), 'HavaTakip');
  }
});

test('kimlik ayarlanmamissa (web) basliklar oldugu gibi, cerezsiz ve onbelleksiz gider', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async (_url: string, _init?: RequestInit) => new Response('ok'));
  const headers = { 'Content-Type': 'text/plain' };
  await request('https://example.com/');
  await request('https://example.com/', { method: 'POST', headers, body: 'x' });
  const [plain, post] = fetch.mock.calls.map((call) => call.arguments[1]!);
  assert.equal(plain.headers, undefined);
  assert.equal(post.headers, headers);
  assert.equal(new Headers(post.headers).has('User-Agent'), false);
  assert.equal(new Headers(post.headers).has('Cache-Control'), false);
  for (const init of [plain, post]) {
    assert.equal(init.credentials, 'omit');
    assert.equal(init.cache, 'no-store');
  }
});

test('goo.gl linklerinden yalnizca /maps/ ile baslayanlar acilir', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async (_url: string) =>
    Object.defineProperty(new Response(''), 'url', { value: DIR })
  );
  for (const link of ['https://goo.gl/abc', 'http://goo.gl/abc', 'https://goo.gl/mapsx/abc', 'https://goo.gl/maps/../abc']) {
    await assert.rejects(readSharedRoute(link), { key: 'noMapsLink' }, link);
  }
  assert.equal(fetch.mock.callCount(), 0);

  const route = await readSharedRoute('https://goo.gl/abc https://goo.gl/maps/abc');
  assert.equal(route.destination.name, 'Ankara');
  assert.deepEqual(fetch.mock.calls.map((call) => call.arguments[0]), ['https://goo.gl/maps/abc']);
});

test('cagiranin verdigi User-Agent ezilmez, nesnesi degistirilmez ve iptali korunur', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async (_url: string, init?: RequestInit) => {
    if (init?.signal?.aborted) throw new Error('iptal');
    return new Response('ok');
  });
  setUserAgent('HavaTakip/1.0.0');
  await request('https://example.com/', { headers: { 'user-agent': 'baska' } });
  assert.equal(new Headers(fetch.mock.calls[0].arguments[1]!.headers).get('User-Agent'), 'baska');

  const headers = new Headers({ Accept: 'text/html' });
  await request('https://example.com/', { headers });
  assert.deepEqual(Object.fromEntries(headers), { accept: 'text/html' });

  await assert.rejects(request('https://example.com/', { signal: AbortSignal.abort() }), { message: 'iptal' });
});
