import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';

import { act, renderHook } from './render-hook.ts';
import { fail, hold, reset, stored } from './fake-async-storage.ts';
import type { RecentTrip } from '../src/lib/history.ts';

type Module = typeof import('../src/hooks/use-recent-trips.ts');

const place = (name: string, latitude: number) => ({ name, latitude, longitude: 30 });
const trip = (name: string, latitude: number): RecentTrip => ({
  origin: place(name, latitude),
  destination: place('Varis', 39),
  via: [],
  avoid: [],
});
const A = trip('A', 40);
const B = trip('B', 41);
const C = trip('C', 42);
const SETTINGS = { language: 'tr', 'tutorial-seen': '1' };
const names = (list: RecentTrip[]) => list.map((item) => item.origin.name);
const saved = () => names(JSON.parse(stored.get('recent-trips') ?? '[]') as RecentTrip[]);

let copies = 0;
/** Liste modulde tutulur; her test yeni bir kopya yukler (uygulamanin yeniden acilmasi gibi). */
async function freshHook() {
  const { useRecentTrips } = (await import(`../src/hooks/use-recent-trips.ts?n=${++copies}`)) as Module;
  return () => renderHook(() => useRecentTrips(), {});
}
const quiet = (t: TestContext) => t.mock.method(console, 'warn', () => {});

test('gecmis silinince liste ve kayit bosalir, dil ve tanitim ayari kalir', async () => {
  reset({ ...SETTINGS, 'recent-trips': JSON.stringify([A, B]) });
  const screen = await (await freshHook())();
  assert.deepEqual(names(screen.last().recent), ['A', 'B']);
  assert.equal(await act(() => screen.last().clear()), true);
  assert.deepEqual(screen.last().recent, []);
  assert.deepEqual(Object.fromEntries(stored), SETTINGS);
});

test('bir ekranda silinen aramalar oteki ekrandan geri gelmez', async () => {
  reset({ 'recent-trips': JSON.stringify([A, B]) });
  const render = await freshHook();
  const first = await render();
  const second = await render();
  assert.deepEqual(names(second.last().recent), ['A', 'B']);
  await act(() => first.last().clear());
  await act(async () => second.last().remember(C));
  assert.deepEqual(saved(), ['C']);
  assert.deepEqual(names(first.last().recent), ['C']);
  assert.deepEqual(names(second.last().recent), ['C']);
});

test('ilk okuma bitmeden silinirse gec gelen kayit listeyi doldurmaz', async () => {
  reset({ 'recent-trips': JSON.stringify([A, B]) });
  const release = hold('getItem');
  const screen = await (await freshHook())();
  await act(() => screen.last().clear());
  await act(async () => release());
  assert.deepEqual(screen.last().recent, []);
  assert.equal(stored.has('recent-trips'), false);
});

test('ilk okuma bitmeden eklenen arama gec gelen kayitla silinmez', async () => {
  reset({ 'recent-trips': JSON.stringify([A, B]) });
  const release = hold('getItem');
  const screen = await (await freshHook())();
  await act(async () => screen.last().remember(C));
  await act(async () => release());
  assert.deepEqual(names(screen.last().recent), ['C']);
  assert.deepEqual(saved(), ['C']);
});

test('eski bir cizimden art arda eklenen aramalarin ikisi de kalir', async () => {
  reset();
  const screen = await (await freshHook())();
  const { remember } = screen.last();
  await act(async () => {
    remember(A);
    remember(B);
  });
  assert.deepEqual(names(screen.last().recent), ['B', 'A']);
  assert.deepEqual(saved(), ['B', 'A']);
});

test('liste hemen bosalir; kayit silinemezse geri gelir ve false doner', async (t) => {
  quiet(t);
  reset({ 'recent-trips': JSON.stringify([A, B]) });
  const screen = await (await freshHook())();
  fail('removeItem');
  assert.equal(await act(() => screen.last().clear()), false);
  assert.ok(screen.renders.some((value, i) => i > 1 && value.recent.length === 0));
  assert.deepEqual(names(screen.last().recent), ['A', 'B']);
  assert.deepEqual(saved(), ['A', 'B']);
});

test('ilk okuma bitmeden istenen silme basarisiz olursa kayittaki liste gorunur', async (t) => {
  quiet(t);
  reset({ 'recent-trips': JSON.stringify([A, B]) });
  const release = hold('getItem');
  const screen = await (await freshHook())();
  fail('removeItem');
  let result: boolean | undefined;
  await act(async () => {
    const clearing = screen.last().clear();
    release();
    result = await clearing;
  });
  assert.equal(result, false);
  assert.deepEqual(names(screen.last().recent), ['A', 'B']);
});

test('silme basarisiz olurken eklenen arama eski listeyle ezilmez', async (t) => {
  quiet(t);
  reset({ 'recent-trips': JSON.stringify([A, B]) });
  const screen = await (await freshHook())();
  fail('removeItem');
  await act(async () => {
    const clearing = screen.last().clear();
    screen.last().remember(C);
    assert.equal(await clearing, false);
  });
  assert.deepEqual(names(screen.last().recent), ['C']);
  assert.deepEqual(saved(), ['C']);
});

test('kayit okunamazsa sonraki ekran yeniden dener', async (t) => {
  quiet(t);
  reset({ 'recent-trips': JSON.stringify([A]) });
  const render = await freshHook();
  fail('getItem');
  const first = await render();
  assert.deepEqual(first.last().recent, []);
  reset({ 'recent-trips': JSON.stringify([A]) });
  const second = await render();
  assert.deepEqual(names(second.last().recent), ['A']);
  assert.deepEqual(names(first.last().recent), ['A']);
});
