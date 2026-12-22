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

type Props = { stops?: typeof STOPS | null; plan: Plan; now?: Date };
const depart = (hour: number): Plan => ({ mode: 'depart', date: new Date(2030, 0, 1, hour) });
// `now` verilmezse her cizimde sahte saat; verilirse TripPlanner gibi 15 sn'de bir guncellenen saat.
const useDuration = ({ stops = STOPS, plan, now = new Date() }: Props) => useRouteDuration(stops, [], plan, now);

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

// Varis - sure, cizimin saati ile 15 sn sonraki saat arasinda: ikinci sorgu saate gore gerekir ya da gerekmez.
const ARRIVAL = new Date(START + HOUR + 10_000);
const arrive: Plan = { mode: 'arrive', date: ARRIVAL };

test('varis: istek saati okumaz, cizimdeki saati kullanir; yukleniyor takili kalmaz', async (t) => {
  const { service, wait } = setup(t);
  // Gercek saat ilerledi ama plan bolumunun saati (15 sn'de bir) henuz guncellenmedi.
  await wait(20_000);
  const hook = await renderHook(useDuration, { plan: arrive, now: new Date(START) });
  await wait(DEBOUNCE);
  // Cizimin saatine gore bulunan cikis gelecekte: istek de ikinci sorguyu atmali.
  assert.deepEqual(service.asked, [ARRIVAL.getTime(), ARRIVAL.getTime() - HOUR]);
  assert.deepEqual(hook.last(), { status: 'ready', seconds: 3600 });
  await hook.unmount();
});

test('varis: istek beklerken saat ilerlerse istek de yeni saati kullanir', async (t) => {
  const { service, wait } = setup(t);
  const hook = await renderHook(useDuration, { plan: arrive, now: new Date(START) });
  await wait(100);
  await hook.rerender({ plan: arrive, now: new Date(START + 15_000) });
  await wait(DEBOUNCE);
  // Yeni saatte bulunan cikis gecmiste: ikinci sorgu ne istekte ne cizimde var.
  assert.deepEqual(service.asked, [ARRIVAL.getTime()]);
  assert.deepEqual(hook.last(), { status: 'ready', seconds: 3600 });
  await hook.unmount();
});

test('varis: istek gidince saat ilerlerse istek ikinci sorguyu atar, cizim ilk sonucla hazir olur', async (t) => {
  const { service, wait } = setup(t);
  let release = (_seconds: number) => {};
  const first = new Promise<number>((resolve) => (release = resolve));
  service.respond = async (departure) => (departure === ARRIVAL.getTime() ? first : 3000);
  const hook = await renderHook(useDuration, { plan: arrive, now: new Date(START) });
  await wait(DEBOUNCE);
  await hook.rerender({ plan: arrive, now: new Date(START + 15_000) });
  await act(async () => release(3600));
  await wait(0);
  // Istek eski saatle karar verdi: bulunan cikisla bir kez daha sordu, cizim yine ilkini gosterir.
  assert.deepEqual(service.asked, [ARRIVAL.getTime(), ARRIVAL.getTime() - HOUR]);
  assert.deepEqual(hook.last(), { status: 'ready', seconds: 3600 });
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
  // Plan bolumu 15 sn'de bir cizer: hata gorunurken bu cizimler yeni istek atmamali.
  for (let i = 0; i < 4; i++) {
    await wait(15_000);
    await hook.rerender({ plan: depart(10) });
  }
  assert.equal(hook.last().status, 'failed');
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
