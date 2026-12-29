import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test, type TestContext } from 'node:test';

import { act, renderHook } from './render-hook.ts';
import { fail, hold, log, reset, stored, widget } from './fake-async-storage.ts';
import { EMPTY_WIDGET } from '../src/lib/widget-data.ts';

type Module = typeof import('../src/hooks/use-widget-trip.ts');

const timeline = (title: string) => [{ date: new Date(0), props: { ...EMPTY_WIDGET, title } }];
const note = () => stored.get('widget-trip');
const quiet = (t: TestContext) => t.mock.method(console, 'warn', () => {});

let copies = 0;
/** Durum modulde tutulur; yeni kopya, uygulamanin yeniden acilmasi demektir. */
async function start() {
  const store = (await import(`../src/hooks/use-widget-trip.ts?n=${++copies}`)) as Module;
  return { ...store, render: () => renderHook(() => store.useWidgetTrip(), {}) };
}

test('yolculuk yazilinca ve silinince butun ekranlar ayni durumu gorur', async () => {
  reset({ 'widget-trip': '0' });
  const store = await start();
  const first = await store.render();
  const second = await store.render();
  await act(() => store.showTripOnWidget(timeline('A'), store.widgetClears()));
  assert.equal(widget.title, 'A');
  assert.deepEqual([first.last().onWidget, second.last().onWidget], [true, true]);
  assert.equal(await act(() => store.clearWidgetTrip()), true);
  assert.equal(widget.title, null);
  assert.deepEqual([first.last().onWidget, second.last().onWidget], [false, false]);
});

test('yazarken once kayit, silerken once widget degisir', async () => {
  reset({ 'widget-trip': '0' });
  const store = await start();
  await store.showTripOnWidget(timeline('A'), store.widgetClears());
  assert.deepEqual(log, ['widget-trip=1', 'widget=A']);
  log.length = 0;
  await store.clearWidgetTrip();
  assert.deepEqual(log, ['widget bosaltildi', 'widget-trip=0']);
});

test('kayit yoksa widget bir kez bosaltilir, sonraki acilista dokunulmaz', async () => {
  reset();
  widget.title = 'Eski';
  const first = await (await start()).render();
  assert.equal(first.last().onWidget, false);
  assert.deepEqual(log, ['widget bosaltildi', 'widget-trip=0']);
  await (await start()).render();
  assert.equal(log.length, 2);
});

test('kayit yokken linkle acilan yolculuk ilk bosaltmayla silinmez', async () => {
  reset();
  const store = await start();
  await store.showTripOnWidget(timeline('Link'), store.widgetClears());
  assert.deepEqual(log, ['widget bosaltildi', 'widget-trip=0', 'widget-trip=1', 'widget=Link']);
});

test('kayit varsa acilista widget degismez', async () => {
  for (const value of ['0', '1']) {
    reset({ 'widget-trip': value });
    widget.title = 'Onceki';
    const screen = await (await start()).render();
    assert.equal(screen.last().onWidget, value === '1');
    assert.equal(widget.title, 'Onceki');
    assert.deepEqual(log, []);
  }
});

test('kayit okunamazsa silme dugmesi gorunur, widget degismez', async (t) => {
  quiet(t);
  reset({ 'widget-trip': '0' });
  fail('getItem');
  const screen = await (await start()).render();
  assert.equal(screen.last().onWidget, true);
  assert.deepEqual(log, []);
});

test('acilista bosaltilamazsa dugme gorunur ve sonraki acilista yeniden denenir', async () => {
  reset();
  widget.works = false;
  const screen = await (await start()).render();
  assert.equal(screen.last().onWidget, true);
  assert.equal(note(), undefined);
  widget.works = true;
  const next = await (await start()).render();
  assert.equal(next.last().onWidget, false);
  assert.equal(note(), '0');
});

test('sirada bekleyen yazma, silme gelince yapilmaz', async () => {
  reset({ 'widget-trip': '0' });
  const store = await start();
  const release = hold('getItem');
  const writing = store.showTripOnWidget(timeline('A'), store.widgetClears());
  const clearing = store.clearWidgetTrip();
  release();
  await Promise.all([writing, clearing]);
  assert.deepEqual(log, ['widget bosaltildi', 'widget-trip=0']);
});

test('kayit surerken silinirse yolculuk widget a hic yazilmaz', async () => {
  reset({ 'widget-trip': '0' });
  const store = await start();
  const screen = await store.render();
  const release = hold('setItem');
  const writing = store.showTripOnWidget(timeline('A'), store.widgetClears());
  await new Promise(setImmediate);
  assert.equal(note(), '1');
  await act(async () => {
    const clearing = store.clearWidgetTrip();
    release();
    await Promise.all([writing, clearing]);
  });
  assert.equal(log.includes('widget=A'), false);
  assert.equal(note(), '0');
  assert.equal(screen.last().onWidget, false);
});

test('silmeden once planlanan yolculuk sonradan geri yazilmaz, yenisi yazilir', async () => {
  reset({ 'widget-trip': '0' });
  const store = await start();
  const planned = store.widgetClears();
  await store.showTripOnWidget(timeline('A'), planned);
  await store.clearWidgetTrip();
  // Acik kalan tahmin ekrani, dil degisince ayni yolculugu yeniden gonderir.
  await store.showTripOnWidget(timeline('A'), planned);
  assert.equal(widget.title, null);
  assert.equal(note(), '0');
  await store.showTripOnWidget(timeline('B'), store.widgetClears());
  assert.equal(widget.title, 'B');
  assert.equal(note(), '1');
});

test('kayit yazilamazsa widget a da yazilmaz', async (t) => {
  quiet(t);
  reset({ 'widget-trip': '0' });
  const store = await start();
  fail('setItem');
  await store.showTripOnWidget(timeline('A'), store.widgetClears());
  assert.equal(widget.title, null);
});

test('widget yoksa (web, Expo Go) silme dugmesi gorunmez', async () => {
  reset({ 'widget-trip': '0' });
  widget.works = false;
  const store = await start();
  const screen = await store.render();
  await act(() => store.showTripOnWidget(timeline('A'), store.widgetClears()));
  assert.equal(screen.last().onWidget, false);
  assert.equal(note(), '0');
});

test('yeni yolculuk yazilamazsa widget taki eski yolculuk silinebilir kalir', async () => {
  reset({ 'widget-trip': '1' });
  widget.title = 'Eski';
  widget.works = false;
  const store = await start();
  const screen = await store.render();
  await act(() => store.showTripOnWidget(timeline('A'), store.widgetClears()));
  assert.equal(screen.last().onWidget, true);
  assert.equal(note(), '1');
});

test('silinemezse false doner ve dugme kalir', async (t) => {
  quiet(t);
  reset({ 'widget-trip': '1' });
  const store = await start();
  const screen = await store.render();
  widget.works = false;
  assert.equal(await act(() => store.clearWidgetTrip()), false);
  assert.equal(screen.last().onWidget, true);
  widget.works = true;
  fail('setItem');
  assert.equal(await act(() => store.clearWidgetTrip()), false);
  assert.equal(screen.last().onWidget, true);
  assert.equal(note(), '1');
});

test('update.ts: yalnizca widget a yazinca true doner, Expo Go da ve web de zararsizdir', async (t) => {
  quiet(t);
  const runtime = { env: 'bare', os: 'ios' };
  const calls: unknown[] = [];
  let broken = false;
  const native = (name: string) => (value: unknown) => {
    if (broken) throw new Error('widget yok');
    calls.push([name, value]);
  };
  const required: string[] = [];
  Object.assign(globalThis, {
    fakeRuntime: runtime,
    // `update.ts` widget modulunu `require` ile gecikmeli yukler; Node'un ES modullerinde `require` yoktur.
    require: (path: string) => {
      required.push(path);
      return { default: { updateTimeline: native('timeline'), updateSnapshot: native('snapshot') } };
    },
  });
  const modules: Record<string, string> = {
    'expo-constants':
      "export const ExecutionEnvironment = { StoreClient: 'storeClient' }; export default { get executionEnvironment() { return fakeRuntime.env; } };",
    'react-native': 'export const Platform = { get OS() { return fakeRuntime.os; } };',
  };
  const hooks = registerHooks({
    resolve: (specifier, context, next) =>
      specifier in modules
        ? { url: `data:text/javascript,${encodeURIComponent(modules[specifier])}`, shortCircuit: true }
        : next(specifier, context),
  });
  t.after(() => {
    hooks.deregister();
    Reflect.deleteProperty(globalThis, 'require');
    Reflect.deleteProperty(globalThis, 'fakeRuntime');
  });
  const { clearTripWidget, updateTripWidget } = await import('../src/widgets/update.ts');
  const trip = timeline('A');

  assert.equal(updateTripWidget(trip), true);
  assert.equal(clearTripWidget(), true);
  runtime.os = 'android';
  assert.equal(updateTripWidget(trip), true);
  assert.equal(clearTripWidget(), true);
  assert.deepEqual(calls, [
    ['timeline', trip],
    ['snapshot', EMPTY_WIDGET],
    ['snapshot', trip[0].props],
    ['snapshot', EMPTY_WIDGET],
  ]);

  broken = true;
  assert.equal(updateTripWidget(trip), false);
  assert.equal(clearTripWidget(), false);

  runtime.env = 'storeClient';
  required.length = 0;
  assert.equal(updateTripWidget(trip), false);
  assert.equal(clearTripWidget(), true);
  assert.deepEqual(required, []);

  const web = await import('../src/widgets/update.web.ts');
  assert.equal(web.updateTripWidget(), false);
  assert.equal(web.clearTripWidget(), true);
});

test('widget bosaldi ama kayit yazilamadiysa butun ekranlar widget in bos oldugunu bilir', async (t) => {
  quiet(t);
  reset({ 'widget-trip': '1' });
  widget.title = 'A';
  const store = await start();
  const screen = await store.render();
  assert.deepEqual(screen.last(), { onWidget: true, emptied: false });
  fail('setItem');
  assert.equal(await act(() => store.clearWidgetTrip()), false);
  assert.equal(widget.title, null);
  assert.deepEqual(screen.last(), { onWidget: true, emptied: true });
  // Sonradan acilan ekran da bilir; yeniden deneme basarisiz olsa da widget bos kalir.
  assert.deepEqual((await store.render()).last(), { onWidget: true, emptied: true });
  widget.works = false;
  assert.equal(await act(() => store.clearWidgetTrip()), false);
  assert.deepEqual(screen.last(), { onWidget: true, emptied: true });
});

test('bosalan widget a yeni yolculuk yazilinca widget bos sayilmaz', async (t) => {
  quiet(t);
  reset({ 'widget-trip': '1' });
  const store = await start();
  const screen = await store.render();
  fail('setItem');
  await act(() => store.clearWidgetTrip());
  assert.equal(screen.last().emptied, true);
  reset({ 'widget-trip': '1' }); // depolama yeniden calisiyor
  await act(() => store.showTripOnWidget(timeline('B'), store.widgetClears()));
  assert.equal(widget.title, 'B');
  assert.deepEqual(screen.last(), { onWidget: true, emptied: false });
});
