import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import { beforeEach, test, type TestContext } from 'node:test';

import { act, renderHook } from './render-hook.ts';

type Listener = (state: string) => void;

/** Sahte telefon: hook ve gercek `update.ts` bunu gorur, widget'a giden her cagri `calls`a yazilir. */
const phone = {
  os: 'ios',
  scheme: 'light',
  environment: 'standalone',
  broken: false,
  listeners: new Set<Listener>(),
  calls: [] as string[],
};
Object.assign(globalThis, {
  phone,
  // `update.ts` widget modulunu ancak gerekince `require` ile yukler.
  require: (path: string) => {
    phone.calls.push(`yukle ${path}`);
    if (phone.broken) throw new Error('ExpoWidgets yok');
    const record = (name: string) => () => phone.calls.push(name);
    return {
      default: { reload: record('reload'), updateTimeline: record('updateTimeline'), updateSnapshot: record('updateSnapshot') },
    };
  },
});

const FAKES: Record<string, string> = {
  'react-native': `
    export const Platform = { get OS() { return phone.os; } };
    export const AppState = {
      addEventListener(_type, listener) {
        phone.listeners.add(listener);
        return { remove: () => phone.listeners.delete(listener) };
      },
    };`,
  '@/hooks/use-color-scheme': 'export const useColorScheme = () => phone.scheme;',
  'expo-constants': `
    export const ExecutionEnvironment = { StoreClient: 'storeClient' };
    export default { get executionEnvironment() { return phone.environment; } };`,
};
registerHooks({
  resolve: (specifier, context, next) =>
    specifier in FAKES
      ? { url: `data:text/javascript,${encodeURIComponent(FAKES[specifier])}`, shortCircuit: true }
      : next(specifier, context),
});
const { useWidgetRefresh } = await import('../src/hooks/use-widget-refresh.ts');

/** Bir yenileme: modul yuklenir (yeni gorunumu kaydeder) ve widget yeniden cizdirilir. */
const REFRESH = ['yukle ./trip-widget', 'reload'];

beforeEach(() => {
  Object.assign(phone, { os: 'ios', scheme: 'light', environment: 'standalone', broken: false, calls: [] });
  phone.listeners.clear();
});

const appState = (state: string) => act(async () => phone.listeners.forEach((listener) => listener(state)));
const render = () => renderHook(() => useWidgetRefresh(), {});

test('uygulama acilinca ve tema degisince widget yenilenir, baska cizimde yenilenmez', async () => {
  for (const os of ['ios', 'android']) {
    Object.assign(phone, { os, scheme: 'light', calls: [] });
    const hook = await render();
    assert.deepEqual(phone.calls, REFRESH, os);
    await hook.rerender({});
    assert.deepEqual(phone.calls, REFRESH, os);
    phone.scheme = 'dark';
    await hook.rerender({});
    assert.deepEqual(phone.calls, [...REFRESH, ...REFRESH], os);
    await hook.unmount();
  }
});

test('Android: uygulama one gelince de yenilenir, kapaninca dinleyici kalmaz', async () => {
  phone.os = 'android';
  const hook = await render();
  phone.calls = [];
  await appState('background');
  assert.deepEqual(phone.calls, []);
  await appState('active');
  assert.deepEqual(phone.calls, REFRESH);
  await hook.unmount();
  assert.equal(phone.listeners.size, 0);
});

test('iOS: one gelince yenilenmez; widget temayi kendisi izler', async () => {
  const hook = await render();
  assert.equal(phone.listeners.size, 0);
  await hook.unmount();
});

test('Expo Go: widget modulu hic yuklenmez', async () => {
  phone.environment = 'storeClient';
  const hook = await render();
  assert.deepEqual(phone.calls, []);
  await hook.unmount();
});

test('widget modulu yuklenemezse uygulama calismaya devam eder', async (t: TestContext) => {
  const warn = t.mock.method(console, 'warn', () => {});
  phone.broken = true;
  const hook = await render();
  assert.equal(warn.mock.callCount(), 1);
  await hook.unmount();
});
