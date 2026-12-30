/** Tahmin ekrani silme sayisini dogru anda alir: silinen yolculuk widget'a donmez, yenisi yazilir. */
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';

import { act } from './render-hook.ts';
import { openApp, router, settle } from './render-screen.ts';
import { reset, stored, widget } from './fake-async-storage.ts';
import { clearRouteCache } from '../src/lib/routing.ts';
import { STRINGS } from '../src/lib/strings.ts';

const TITLE = 'Ankara → Bolu';
const LINE = { coordinates: [[32.85, 39.92], [31.61, 40.73]] };

/** Yeni acilmis uygulama; rota servisi `answer` cagrilinca yanit verir. */
async function start(t: TestContext) {
  t.mock.method(console, 'warn', () => {});
  clearRouteCache();
  t.after(clearRouteCache);
  reset({ 'widget-trip': '0' });
  router.params = {
    trip: JSON.stringify({
      origin: { name: 'Ankara', latitude: 39.92, longitude: 32.85 },
      destination: { name: 'Bolu', latitude: 40.73, longitude: 31.61 },
      via: [],
      // Tahmin sinirindan ileri: hava durumu istenmez, yalnizca rota istenir.
      departure: Date.now() + 20 * 86_400_000,
    }),
  };
  const waiting: (() => void)[] = [];
  t.mock.method(globalThis, 'fetch', async (input: string | URL) => {
    assert.equal(new URL(input).hostname, 'router.project-osrm.org');
    await new Promise<void>((resolve) => waiting.push(resolve));
    const steps = [{ geometry: LINE, distance: 190_000, duration: 7200 }];
    return Response.json({ code: 'Ok', routes: [{ distance: 190_000, duration: 7200, legs: [{ steps }] }] });
  });
  /** Kosul saglanana kadar bekler; saglanmazsa hata verir. */
  async function until(done: () => boolean, what: string) {
    for (let i = 0; i < 200 && !done(); i++) await settle();
    assert.ok(done(), what);
  }
  const app = await openApp();
  const clear = () => act(() => app.clearWidgetTrip());
  return {
    app,
    clear,
    async open() {
      const screen = await app.open('app/result.tsx');
      t.after(() => screen.close());
      return screen;
    },
    async answer() {
      await until(() => waiting.length > 0, 'rota istenmedi');
      waiting.splice(0).forEach((resolve) => resolve());
    },
    shown: (screen: { text: () => string }) => until(() => screen.text().includes(TITLE), 'tahmin gorunmedi'),
    until,
  };
}

test('planlama surerken gecmis silinirse yolculuk widget a yazilmaz', async (t) => {
  const { open, clear, answer, shown } = await start(t);
  const screen = await open();
  await clear();
  await answer();
  await shown(screen);
  assert.equal(widget.title, null);
  assert.equal(stored.get('widget-trip'), '0');
});

test('daha once silinmis olsa da yeni planlanan yolculuk widget a yazilir', async (t) => {
  const { open, clear, answer, shown, until } = await start(t);
  await clear();
  await clear();
  const screen = await open();
  await answer();
  await shown(screen);
  await until(() => widget.title === TITLE, 'widget yazilmadi');
  assert.equal(stored.get('widget-trip'), '1');
});

test('silindikten sonra dil degisince eski tahmin widget a geri yazilmaz', async (t) => {
  const { app, open, clear, answer, shown, until } = await start(t);
  const screen = await open();
  await answer();
  await shown(screen);
  await until(() => widget.title === TITLE, 'widget yazilmadi');
  await clear();
  await app.setLanguage('en');
  await until(() => screen.text().includes(STRINGS.en.result.notice), 'dil degismedi');
  assert.equal(widget.title, null);
  assert.equal(stored.get('widget-trip'), '0');
});
