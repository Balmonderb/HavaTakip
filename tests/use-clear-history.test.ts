import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';

import { act, renderHook } from './render-hook.ts';
import { fail, log, reset, stored, widget } from './fake-async-storage.ts';
import { EMPTY_WIDGET } from '../src/lib/widget-data.ts';

const { useClearHistory } = await import('../src/hooks/use-clear-history.ts');
const { useRecentTrips } = await import('../src/hooks/use-recent-trips.ts');
const { showTripOnWidget, widgetClears } = await import('../src/hooks/use-widget-trip.ts');

const place = (name: string) => ({ name, latitude: 40, longitude: 30 });

/** Listede ve widget'ta birer yolculuk olan ekran. */
async function start(t: TestContext) {
  t.mock.method(console, 'warn', () => {});
  reset({ 'widget-trip': '0' });
  const screen = await renderHook(() => ({ clearHistory: useClearHistory(), ...useRecentTrips() }), {});
  t.after(() => screen.unmount());
  await act(async () => {
    screen.last().remember({ origin: place('A'), destination: place('B'), via: [], avoid: [] });
    await showTripOnWidget([{ date: new Date(0), props: { ...EMPTY_WIDGET, title: 'A' } }], widgetClears());
  });
  assert.equal(widget.title, 'A');
  assert.equal(screen.last().recent.length, 1);
  log.length = 0;
  return screen;
}

test('gecmisi temizle: once widget, sonra liste silinir', async (t) => {
  const screen = await start(t);
  assert.equal(await act(() => screen.last().clearHistory()), true);
  assert.deepEqual(log, ['widget bosaltildi', 'widget-trip=0', 'recent-trips silindi']);
  assert.deepEqual(screen.last().recent, []);
});

test('widget bosaltilamazsa liste yine silinir ve hata bildirilir', async (t) => {
  const screen = await start(t);
  widget.works = false;
  assert.equal(await act(() => screen.last().clearHistory()), false);
  assert.equal(stored.has('recent-trips'), false);
  assert.deepEqual(screen.last().recent, []);
});

test('liste silinemezse widget yine bosaltilir ve hata bildirilir', async (t) => {
  const screen = await start(t);
  fail('removeItem');
  assert.equal(await act(() => screen.last().clearHistory()), false);
  assert.equal(widget.title, null);
  assert.equal(screen.last().recent.length, 1);
});

test('AC-7, AC-27: silinen yolculuktan cihazda iz kalmaz, ayarlar kalir, yeniden acilista da liste bostur', async (t) => {
  const screen = await start(t);
  stored.set('language', 'tr');
  stored.set('tutorial-seen', '1');
  assert.match(stored.get('recent-trips') ?? '', /"latitude":40/);
  assert.equal(await act(() => screen.last().clearHistory()), true);
  // Listenin tamami karsilastirilir: yeni bir kayit yolculuk saklamaya baslarsa bu test kirilir.
  assert.deepEqual(Object.fromEntries(stored), { language: 'tr', 'tutorial-seen': '1', 'widget-trip': '0' });
  assert.equal(widget.title, null);

  const copy = 1; // sorgu, modulun yeni bir kopyasini yukler
  const reopened = (await import(`../src/hooks/use-recent-trips.ts?n=${copy}`)) as typeof import('../src/hooks/use-recent-trips.ts');
  const next = await renderHook(() => reopened.useRecentTrips(), {});
  t.after(() => next.unmount());
  assert.deepEqual(next.last().recent, []);
});

test('yarim kalan silme yeniden denenince tamamlanir', async (t) => {
  const screen = await start(t);
  widget.works = false;
  assert.equal(await act(() => screen.last().clearHistory()), false);
  assert.equal(widget.title, 'A');
  widget.works = true;
  assert.equal(await act(() => screen.last().clearHistory()), true);
  assert.equal(widget.title, null);
  assert.equal(stored.get('widget-trip'), '0');
  assert.equal(stored.has('recent-trips'), false);
});
