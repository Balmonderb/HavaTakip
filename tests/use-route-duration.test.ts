import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';

import { act, renderHook } from './render-hook.ts';
import type { Plan } from '../src/lib/departure.ts';

// `@/` yollari render-hook ile tanitildiktan sonra yuklenir.
const { useRouteDuration } = await import('../src/hooks/use-route-duration.ts');
const { clearRouteCache, fetchRouteCached, setAppleRouter } = await import('../src/lib/routing.ts');

const STOPS = [
  { latitude: 41, longitude: 29 },
  { latitude: 39.9, longitude: 32.8 },
];
const START = new Date(2030, 0, 1, 8).getTime();
const HOUR = 3_600_000;
const DEBOUNCE = 500;

type Props = { stops?: typeof STOPS | null; plan: Plan };
const depart = (hour: number): Plan => ({ mode: 'depart', date: new Date(2030, 0, 1, hour) });
const useDuration = ({ stops = STOPS, plan }: Props) => useRouteDuration(stops, [], plan, new Date());

/** Sahte saat ve rota servisi. `respond`: her istegin suresi (sn) ya da hatasi; istekler `asked`da. */
function setup(t: TestContext) {
  clearRouteCache();
  t.mock.method(console, 'warn', () => {});
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: START });
  // Apple hata verince denenen OSRM de basarisiz olsun: cevrimdisi gibi.
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('network');
  });
  const service = { asked: [] as number[], respond: (async () => 3600) as (departure: number) => Promise<number> };
  setAppleRouter({
    route: async (_stops, { departure }) => {
      service.asked.push(departure);
      const duration = await service.respond(departure);
      return { distance: 1000, duration, steps: [] };
    },
  });
  t.after(() => {
    setAppleRouter(null);
    clearRouteCache();
  });
  return { service, wait: (ms: number) => act(async () => t.mock.timers.tick(ms)) };
}

test('plan bolumu acilinca tek istek atilir, zaman ilerleyince yeniden sorulmaz', async (t) => {
  const { service, wait } = setup(t);
  const hook = await renderHook(useDuration, { plan: depart(10) });
  assert.deepEqual(hook.last(), { status: 'loading' });
  assert.equal(service.asked.length, 0);
  await wait(DEBOUNCE);
  assert.deepEqual(hook.last(), { status: 'ready', seconds: 3600 });
  for (let i = 0; i < 8; i++) {
    await wait(15_000);
    await hook.rerender({ plan: depart(10) });
  }
  assert.deepEqual(service.asked, [depart(10).date.getTime()]);
  await hook.unmount();
});

test('duraklar secilmediyse istek atilmaz', async (t) => {
  const { service, wait } = setup(t);
  const hook = await renderHook(useDuration, { stops: null, plan: depart(10) });
  await wait(DEBOUNCE);
  assert.deepEqual(hook.last(), { status: 'idle' });
  assert.equal(service.asked.length, 0);
  await hook.unmount();
});

test('art arda saat degisince yalnizca son saat sorulur', async (t) => {
  const { service, wait } = setup(t);
  const hook = await renderHook(useDuration, { plan: depart(10) });
  for (const hour of [11, 12, 13]) {
    await wait(100);
    await hook.rerender({ plan: depart(hour) });
  }
  await wait(DEBOUNCE);
  assert.deepEqual(service.asked, [depart(13).date.getTime()]);
  await hook.unmount();
});

test('oneri rotayi once sorduysa sure ilk cizimde gorunur, istek atilmaz', async (t) => {
  const { service, wait } = setup(t);
  await fetchRouteCached(STOPS, depart(10).date);
  const hook = await renderHook(useDuration, { plan: depart(10) });
  assert.deepEqual(hook.renders[0], { status: 'ready', seconds: 3600 });
  await wait(DEBOUNCE);
  assert.equal(service.asked.length, 1);
  await hook.unmount();
});

test('acikken onbellege baska yer yazinca sure hemen gorunur; baska rota yazilinca cizilmez', async (t) => {
  const { service, wait } = setup(t);
  const hook = await renderHook(useDuration, { plan: depart(10) });
  const before = hook.renders.length;
  await act(async () => void (await fetchRouteCached([...STOPS].reverse(), depart(10).date)));
  assert.equal(hook.renders.length, before);
  // Ust bilesen yeniden cizilmeden, bekleme (DEBOUNCE) dolmadan.
  await act(async () => void (await fetchRouteCached(STOPS, depart(10).date)));
  assert.deepEqual(hook.last(), { status: 'ready', seconds: 3600 });
  await wait(DEBOUNCE);
  assert.equal(service.asked.length, 2);
  await hook.unmount();
});

test('varis secilince iki istek atilir: varis saati, sonra bulunan cikis', async (t) => {
  const { service, wait } = setup(t);
  const arrival = depart(14).date;
  service.respond = async (departure) => (departure === arrival.getTime() ? 3600 : 5400);
  const hook = await renderHook(useDuration, { plan: { mode: 'arrive', date: arrival } as Plan });
  await wait(DEBOUNCE);
  assert.deepEqual(hook.last(), { status: 'ready', seconds: 5400 });
  assert.deepEqual(service.asked, [arrival.getTime(), arrival.getTime() - HOUR]);
  await hook.unmount();
});

test('hata gorunurken istek tekrarlanmaz, Yeniden dene bir kez sorar', async (t) => {
  const { service, wait } = setup(t);
  service.respond = async () => Promise.reject(new Error('offline'));
  const hook = await renderHook(useDuration, { plan: depart(10) });
  await wait(DEBOUNCE);
  assert.equal(hook.last().status, 'failed');
  for (let i = 0; i < 8; i++) {
    await wait(15_000);
    await hook.rerender({ plan: depart(10) });
  }
  assert.equal(service.asked.length, 1);

  service.respond = async () => 3600;
  const failed = hook.last();
  await act(async () => void (failed.status === 'failed' && failed.retry()));
  assert.deepEqual(hook.last(), { status: 'loading' });
  await wait(DEBOUNCE);
  assert.deepEqual(hook.last(), { status: 'ready', seconds: 3600 });
  assert.equal(service.asked.length, 2);
  await hook.unmount();
});

const EXPIRY = 30 * 60_000;

test('kaydin suresi dolunca eski sure gorunur kalir, bir kez yenilenir', async (t) => {
  const { service, wait } = setup(t);
  const hook = await renderHook(useDuration, { plan: depart(10) });
  await wait(DEBOUNCE);
  const shown = hook.renders.length;
  service.respond = async () => 4200;
  await wait(EXPIRY);
  await hook.rerender({ plan: depart(10) });
  assert.deepEqual(hook.last(), { status: 'ready', seconds: 3600 });
  await wait(DEBOUNCE);
  assert.deepEqual(hook.last(), { status: 'ready', seconds: 4200 });
  assert.ok(hook.renders.slice(shown).every(({ status }) => status === 'ready'));
  assert.equal(service.asked.length, 2);
  await hook.unmount();
});

test('varis seciliyken yenilemenin iki istegi arasinda da eski sure gorunur', async (t) => {
  const { service, wait } = setup(t);
  const plan: Plan = { mode: 'arrive', date: depart(14).date };
  const hook = await renderHook(useDuration, { plan });
  await wait(DEBOUNCE);
  const shown = hook.renders.length;
  // Yeni sure farkli: ikinci istegin saati de degisir.
  service.respond = async () => 4200;
  await wait(EXPIRY);
  await hook.rerender({ plan });
  await wait(DEBOUNCE);
  assert.deepEqual(hook.last(), { status: 'ready', seconds: 4200 });
  assert.ok(hook.renders.slice(shown).every(({ status }) => status === 'ready'));
  assert.equal(service.asked.length, 4);
  await hook.unmount();
});

test('saat degisince eski sure gosterilmez', async (t) => {
  const { wait } = setup(t);
  const hook = await renderHook(useDuration, { plan: depart(10) });
  await wait(DEBOUNCE);
  await hook.rerender({ plan: depart(11) });
  assert.deepEqual(hook.last(), { status: 'loading' });
  await hook.unmount();
});

test('yenileme basarisizsa hata gorunur; duzelince sonraki yenilemede eski hata donmez', async (t) => {
  const { service, wait } = setup(t);
  const hook = await renderHook(useDuration, { plan: depart(10) });
  await wait(DEBOUNCE);
  service.respond = async () => Promise.reject(new Error('offline'));
  await wait(EXPIRY);
  await hook.rerender({ plan: depart(10) });
  await wait(DEBOUNCE);
  assert.equal(hook.last().status, 'failed');
  await wait(60_000);
  assert.equal(service.asked.length, 2);

  // Sure baska yerden (oneri) gelir: hata kalkar.
  service.respond = async () => 3600;
  await act(async () => void (await fetchRouteCached(STOPS, depart(10).date)));
  assert.deepEqual(hook.last(), { status: 'ready', seconds: 3600 });
  await wait(EXPIRY);
  await hook.rerender({ plan: depart(10) });
  assert.deepEqual(hook.last(), { status: 'ready', seconds: 3600 });
  await wait(DEBOUNCE);
  assert.equal(service.asked.length, 4);
  await hook.unmount();
});
