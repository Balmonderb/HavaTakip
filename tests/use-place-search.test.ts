import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';

import { act, renderHook } from './render-hook.ts';
import type { PlaceField } from '../src/lib/places.ts';
import type { Language } from '../src/lib/strings.ts';

// `@/` yollari render-hook ile tanitildiktan sonra yuklenir.
const { usePlaceSearch } = await import('../src/hooks/use-place-search.ts');

const DEBOUNCE = 400;

type Props = { field: PlaceField; language?: Language };
const useSearch = ({ field, language = 'tr' }: Props) => usePlaceSearch(field, language);
const typed = (text: string): PlaceField => ({ text, place: null });
const picked = (name: string): PlaceField => ({ text: name, place: { name, latitude: 1, longitude: 2 } });

/** Photon yaniti: `name` adli tek yer. */
const found = (name: string, type = 'city') =>
  Response.json({ features: [{ geometry: { coordinates: [2, 1] }, properties: { name, type } }] });

type Request = { query: string | null; lang: string | null; signal: AbortSignal; respond: (response: Response) => Promise<void> };

/** Sahte saat ve arama servisi; her istek test yanitlayana kadar bekler. */
function setup(t: TestContext) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 0 });
  const requests: Request[] = [];
  t.mock.method(globalThis, 'fetch', (url: string, init: RequestInit) => {
    const { searchParams } = new URL(url);
    return new Promise<Response>((resolve) => {
      requests.push({
        query: searchParams.get('q'),
        lang: searchParams.get('lang'),
        signal: init.signal as AbortSignal,
        respond: (response) =>
          act(async () => {
            resolve(response);
            await new Promise((done) => setImmediate(done));
          }),
      });
    });
  });
  return { requests, wait: (ms: number) => act(async () => t.mock.timers.tick(ms)) };
}

const names = (search: ReturnType<typeof usePlaceSearch>) =>
  search.status === 'ready' ? search.places.map(({ place }) => place.name) : search.status;

test('yazma durunca tek istek atilir ve sonuc bolge isaretiyle gelir', async (t) => {
  const { requests, wait } = setup(t);
  const hook = await renderHook(useSearch, { field: typed('ank') });
  await wait(DEBOUNCE - 1);
  await hook.rerender({ field: typed(' ankara ') });
  await wait(DEBOUNCE - 1);
  assert.equal(requests.length, 0);
  assert.deepEqual(hook.last(), { status: 'searching' });
  await wait(1);
  assert.deepEqual(requests.map(({ query }) => query), ['ankara']);
  await requests[0].respond(found('Ankara', 'state'));
  assert.deepEqual(hook.last(), {
    status: 'ready',
    places: [{ place: { name: 'Ankara', latitude: 1, longitude: 2 }, region: true }],
  });
  await hook.unmount();
});

test('kisa metin ve secilmis yer icin arama yapilmaz', async (t) => {
  const { requests, wait } = setup(t);
  const hook = await renderHook(useSearch, { field: typed('') });
  for (const field of [typed('an'), typed('  an  '), picked('Ankara')]) {
    await hook.rerender({ field });
    await wait(DEBOUNCE);
    assert.deepEqual(hook.last(), { status: 'idle' });
  }
  assert.equal(requests.length, 0);
  await hook.unmount();
});

test('metin degisince eski istek iptal edilir, gec gelen yaniti gosterilmez', async (t) => {
  const { requests, wait } = setup(t);
  const hook = await renderHook(useSearch, { field: typed('ankara') });
  await wait(DEBOUNCE);
  await hook.rerender({ field: typed('izmir') });
  assert.ok(requests[0].signal.aborted);
  await wait(DEBOUNCE);
  await requests[1].respond(found('İzmir'));
  await requests[0].respond(found('Ankara'));
  assert.deepEqual(names(hook.last()), ['İzmir']);
  await hook.unmount();
});

test('yer secilince sonuclar kalkar ve suren istek iptal edilir', async (t) => {
  const { requests, wait } = setup(t);
  const hook = await renderHook(useSearch, { field: typed('ankara') });
  await wait(DEBOUNCE);
  await hook.rerender({ field: picked('Ankara') });
  assert.ok(requests[0].signal.aborted);
  await requests[0].respond(found('Ankara'));
  assert.deepEqual(hook.last(), { status: 'idle' });
  await hook.unmount();
});

test('diger alana gecince onun metni aranir, oncekinin sonuclari gosterilmez', async (t) => {
  const { requests, wait } = setup(t);
  const hook = await renderHook(useSearch, { field: typed('ankara') });
  await wait(DEBOUNCE);
  await requests[0].respond(found('Ankara'));
  const before = hook.renders.length;
  await hook.rerender({ field: typed('konya') });
  assert.ok(hook.renders.slice(before).every(({ status }) => status === 'searching'));
  await wait(DEBOUNCE);
  await requests[1].respond(found('Konya'));
  assert.deepEqual(names(hook.last()), ['Konya']);
  await hook.unmount();
});

test('sonuc yoksa bos liste, hata varsa hata doner; yeni arama hatayi siler', async (t) => {
  const { requests, wait } = setup(t);
  const hook = await renderHook(useSearch, { field: typed('qqqq') });
  await wait(DEBOUNCE);
  await requests[0].respond(Response.json({ features: [] }));
  assert.deepEqual(hook.last(), { status: 'ready', places: [] });

  await hook.rerender({ field: typed('ankara') });
  await wait(DEBOUNCE);
  await requests[1].respond(new Response(null, { status: 400 }));
  const failed = hook.last();
  assert.ok(failed.status === 'failed' && (failed.error as { key?: string }).key === 'placeSearch');

  await hook.rerender({ field: typed('konya') });
  assert.deepEqual(hook.last(), { status: 'searching' });
  await wait(DEBOUNCE);
  await requests[2].respond(found('Konya'));
  assert.deepEqual(names(hook.last()), ['Konya']);
  await hook.unmount();
});

test('dil degisince ayni metin yeni dilde yeniden aranir', async (t) => {
  const { requests, wait } = setup(t);
  const hook = await renderHook(useSearch, { field: typed('ankara'), language: 'tr' } as Props);
  await wait(DEBOUNCE);
  await requests[0].respond(found('Ankara'));
  await hook.rerender({ field: typed('ankara'), language: 'en' });
  await wait(DEBOUNCE);
  assert.deepEqual(requests.map(({ lang }) => lang), ['default', 'en']);
  await requests[1].respond(found('Ankara City'));
  assert.deepEqual(names(hook.last()), ['Ankara City']);
  await hook.unmount();
});
