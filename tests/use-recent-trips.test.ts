import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';

import { act, renderHook } from './render-hook.ts';
import storage, { fail, hold, reset, stored } from './fake-async-storage.ts';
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
/** Bundan sonraki okumalar bekler; donen fonksiyon hepsini hatayla bitirir. */
function holdFailingRead(t: TestContext) {
  const { promise, reject } = Promise.withResolvers<never>();
  promise.catch(() => {});
  const { mock } = t.mock.method(storage, 'getItem', () => promise);
  return () => {
    mock.restore();
    reject(new Error('getItem calismadi'));
  };
}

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

test('kayit okunamazsa acik butun ekranlar telefonda arama olabilecegini bilir', async (t) => {
  quiet(t);
  reset({ 'recent-trips': JSON.stringify([A]) });
  const release = holdFailingRead(t);
  const render = await freshHook();
  const first = await render();
  const second = await render();
  assert.equal(first.last().unread, false);
  await act(async () => release());
  assert.equal(first.last().unread, true);
  assert.equal(second.last().unread, true);
  // Sonraki okuma basarili olunca hepsinde kalkar.
  const third = await render();
  for (const screen of [first, second, third]) {
    assert.equal(screen.last().unread, false);
    assert.deepEqual(names(screen.last().recent), ['A']);
  }
});

test('kayit okunur ama bos cikarsa telefonda arama olabilir denmez', async () => {
  reset();
  const screen = await (await freshHook())();
  assert.ok(screen.renders.every((value) => !value.unread));
});

test('okunamayan kaydin uzerine yeni arama yazilinca uyari kalkar, sonraki ekran geri getirmez', async (t) => {
  quiet(t);
  reset({ 'recent-trips': JSON.stringify([A]) });
  fail('getItem');
  const render = await freshHook();
  const first = await render();
  assert.equal(first.last().unread, true);
  await act(async () => first.last().remember(C));
  assert.equal(first.last().unread, false);
  const second = await render();
  assert.equal(second.last().unread, false);
  assert.deepEqual(names(second.last().recent), ['C']);
  assert.deepEqual(saved(), ['C']);
});

test('okunamayan kayit silinince uyari kalkar, sonraki ekran geri getirmez', async (t) => {
  quiet(t);
  reset({ 'recent-trips': JSON.stringify([A]) });
  fail('getItem');
  const render = await freshHook();
  const first = await render();
  assert.equal(await act(() => first.last().clear()), true);
  assert.equal(first.last().unread, false);
  assert.equal(stored.has('recent-trips'), false);
  const second = await render();
  assert.equal(second.last().unread, false);
});

test('okunamayan kayit silinemezse uyari hic kalkmaz', async (t) => {
  quiet(t);
  reset({ 'recent-trips': JSON.stringify([A]) });
  fail('getItem');
  const screen = await (await freshHook())();
  fail('removeItem');
  const before = screen.renders.length;
  assert.equal(await act(() => screen.last().clear()), false);
  assert.ok(screen.renders.slice(before).every((value) => value.unread));
  assert.equal(screen.last().unread, true);
});

test('yeni arama ya da silmeden sonra hata veren ilk okuma uyari gostermez', async (t) => {
  quiet(t);
  for (const change of ['remember', 'clear'] as const) {
    reset({ 'recent-trips': JSON.stringify([A]) });
    const release = holdFailingRead(t);
    const screen = await (await freshHook())();
    await act(async () => {
      if (change === 'remember') screen.last().remember(C);
      else await screen.last().clear();
    });
    await act(async () => release());
    assert.equal(screen.last().unread, false, change);
    assert.deepEqual(names(screen.last().recent), change === 'remember' ? ['C'] : [], change);
  }
});

test('silme surerken baslayan okuma silmeden sonra hata verirse uyari gostermez', async (t) => {
  quiet(t);
  reset({ 'recent-trips': JSON.stringify([A]) });
  const failFirst = holdFailingRead(t);
  const render = await freshHook();
  const first = await render();
  await act(async () => failFirst());
  assert.equal(first.last().unread, true);

  const finishClear = hold('removeItem');
  const failSecond = holdFailingRead(t);
  let clearing: Promise<boolean> | undefined;
  await act(async () => {
    clearing = first.last().clear();
  });
  const second = await render(); // okunamayan kaydi yeniden okur
  await act(async () => {
    finishClear();
    assert.equal(await clearing, true);
  });
  await act(async () => failSecond());
  assert.equal(first.last().unread, false);
  assert.equal(second.last().unread, false);
});
