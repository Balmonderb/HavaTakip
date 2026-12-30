/** Plan ekraninda "Gecmisi temizle": dugme, onay penceresi ve hata, gercek ekran cizilerek. */
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';

import { renderHook } from './render-hook.ts';
import { announced, openApp, Platform, settle } from './render-screen.ts';
import { fail, hold, log, reset, stored, widget } from './fake-async-storage.ts';
import { STRINGS } from '../src/lib/strings.ts';

const place = (name: string) => ({ name, latitude: 40, longitude: 30 });
const TRIPS = JSON.stringify([{ origin: place('Ankara'), destination: place('Bolu'), via: [], avoid: [] }]);
const ROW = 'Ankara → Bolu';
const ERROR = STRINGS.tr.errors.clearHistory;

/** Telefonda bu kayitlar varken acilan Plan ekrani; `title` widget'ta gorunen yolculuk. */
async function start(t: TestContext, data: Record<string, string>, title: string | null = null) {
  t.mock.method(console, 'warn', () => {});
  reset(data);
  widget.title = title;
  announced.length = 0;
  const screen = await (await openApp()).open('app/index.tsx');
  t.after(() => screen.close());
  return screen;
}
const withTrip = (t: TestContext) => start(t, { 'recent-trips': TRIPS, 'widget-trip': '1' }, 'Ankara');

test('AC-8: onaylaninca liste, kayit ve widget bosalir, pencere ve dugme kalkar', async (t) => {
  const screen = await withTrip(t);
  assert.ok(screen.text().includes(ROW));
  assert.equal(screen.has('confirm-dialog'), false);
  await screen.press('clear-history');
  assert.ok(screen.has('confirm-dialog'));
  assert.deepEqual(log, [], 'sormadan silinmemeli');

  await screen.press('confirm-accept');
  assert.deepEqual(log, ['widget bosaltildi', 'widget-trip=0', 'recent-trips silindi']);
  assert.equal(widget.title, null);
  assert.equal(screen.text().includes(ROW), false);
  for (const id of ['confirm-dialog', 'clear-history', 'clear-history-error']) assert.equal(screen.has(id), false, id);
});

for (const [name, cancel] of [
  ['Vazgec dugmesi', (screen) => screen.press('confirm-cancel')],
  ['kutunun disina dokunmak', (screen) => screen.press('confirm-backdrop')],
  ['ekran okuyucuyla kutunun disi', (screen) => screen.accessibilityTap('confirm-backdrop')],
  ['Android geri tusu', (screen) => screen.back()],
] satisfies [string, (screen: Awaited<ReturnType<typeof start>>) => Promise<void>][]) {
  test(`AC-8: ${name} pencereyi kapatir, hicbir sey silinmez`, async (t) => {
    const screen = await withTrip(t);
    await screen.press('clear-history');
    await cancel(screen);
    assert.equal(screen.has('confirm-dialog'), false);
    assert.deepEqual(log, []);
    assert.equal(stored.get('recent-trips'), TRIPS);
    assert.equal(widget.title, 'Ankara');
    assert.ok(screen.text().includes(ROW));
    assert.ok(screen.has('clear-history'));
  });
}

test('silme basarisizsa hata ve dugme gorunur; yeniden denerken hata kalkar, basarinca ikisi de kalkar', async (t) => {
  const screen = await withTrip(t);
  widget.works = false;
  for (const attempt of ['ilk', 'ikinci']) {
    await screen.press('clear-history');
    await screen.press('confirm-accept');
    assert.equal(screen.textOf('clear-history-error'), ERROR, attempt);
    assert.ok(screen.has('clear-history'), attempt);
  }

  widget.works = true;
  await screen.press('clear-history');
  const release = hold('setItem');
  await screen.press('confirm-accept');
  assert.equal(screen.has('clear-history-error'), false, 'eski hata silme surerken kalmamali');
  await settle(release);
  assert.equal(screen.has('clear-history-error'), false);
  assert.equal(screen.has('clear-history'), false);
});

test('yalnizca liste silinemezse de hata gorunur ve liste geri gelir', async (t) => {
  const screen = await withTrip(t);
  fail('removeItem');
  await screen.press('clear-history');
  await screen.press('confirm-accept');
  assert.equal(screen.textOf('clear-history-error'), ERROR);
  assert.ok(screen.text().includes(ROW));
});

test('silme hatasi iOS ta her seferinde VoiceOver a duyurulur, basarili silme duyurulmaz', async (t) => {
  Platform.OS = 'ios';
  t.after(() => (Platform.OS = 'android'));
  const screen = await withTrip(t);
  widget.works = false;
  for (let i = 0; i < 2; i++) {
    await screen.press('clear-history');
    await screen.press('confirm-accept');
  }
  assert.deepEqual(announced, [ERROR, ERROR]);
  widget.works = true;
  await screen.press('clear-history');
  await screen.press('confirm-accept');
  assert.equal(announced.length, 2);
});

test('AC-9: silinecek bir sey yoksa dugme gorunmez', async (t) => {
  const screen = await start(t, { 'widget-trip': '0' });
  assert.equal(screen.has('clear-history'), false);
});

test('AC-9: yalnizca widget ta yolculuk varsa dugme ve aciklama gorunur, silince widget bosalir', async (t) => {
  const screen = await start(t, { 'widget-trip': '1' }, 'Link');
  assert.equal(screen.textOf('widget-trip-note'), STRINGS.tr.history.widgetOnly);
  await screen.press('clear-history');
  await screen.press('confirm-accept');
  assert.equal(widget.title, null);
  assert.equal(screen.has('widget-trip-note'), false);
  assert.equal(screen.has('clear-history'), false);
});

test('widget bosken yalnizca listede arama varsa dugme gorunur', async (t) => {
  const screen = await start(t, { 'recent-trips': TRIPS, 'widget-trip': '0' });
  assert.ok(screen.has('clear-history'));
});

test('AC-34: arama kaydi okunamazsa, liste ve widget bos olsa da dugme gorunur; silince kalkar', async (t) => {
  t.mock.method(console, 'warn', () => {});
  reset({ 'recent-trips': TRIPS, 'widget-trip': '0' });
  const app = await openApp();
  // Once widget kaydi okunur: o da okunamasaydi dugme `onWidget` yuzunden gorunurdu.
  const note = await renderHook(() => app.useWidgetTrip(), {});
  t.after(() => note.unmount());
  fail('getItem');
  const screen = await app.open('app/index.tsx');
  t.after(() => screen.close());
  assert.equal(note.last().onWidget, false);
  assert.equal(screen.text().includes(ROW), false);
  assert.ok(screen.has('clear-history'));

  await screen.press('clear-history');
  await screen.press('confirm-accept');
  assert.equal(stored.has('recent-trips'), false);
  assert.equal(screen.has('clear-history'), false);
});

test('silme basarisiz olup liste de widget da bos gorunurse hata ve dugme yine gorunur', async (t) => {
  t.mock.method(console, 'warn', () => {});
  reset({ 'widget-trip': '0' });
  fail('getItem');
  const screen = await (await openApp()).open('app/index.tsx');
  t.after(() => screen.close());
  await screen.press('clear-history');
  // Artik okunabiliyor ve kayit bos; yalnizca silme hata verir. Dugmeyi gosteren tek sey hatadir.
  reset({ 'widget-trip': '0' });
  fail('removeItem');
  await screen.press('confirm-accept');
  assert.equal(screen.textOf('clear-history-error'), ERROR);
  assert.ok(screen.has('clear-history'));
});
