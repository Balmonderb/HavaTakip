import assert from 'node:assert/strict';
import { test } from 'node:test';

import { act, renderHook } from './render-hook.ts';

// `@/` yollari render-hook ile tanitildiktan sonra yuklenir.
const { useTextSizeKey, useTextSizeProbe } = await import('../src/hooks/use-text-size.ts');

type Probe = ReturnType<typeof useTextSizeProbe>;
const layout = (width: number, height: number) => ({ nativeEvent: { layout: { x: 0, y: 0, width, height } } });
const measure = (hook: { last: () => Probe }, width: number, height: number) =>
  act(async () => hook.last().onLayout(layout(width, height)));

test('acilistaki ilk olcum yazilari yeniden kurdurmaz', async () => {
  const hook = await renderHook(() => useTextSizeProbe(), {});
  assert.equal(hook.last().revision, 0);
  await measure(hook, 64, 19);
  assert.equal(hook.last().revision, 0);
});

test('yazi boyutu her uygulandiginda anahtar degisir, eski boyuta donunce de', async () => {
  const hook = await renderHook(() => useTextSizeProbe(), {});
  await measure(hook, 64, 19);
  await measure(hook, 83, 24);
  assert.equal(hook.last().revision, 1);
  await measure(hook, 64, 19);
  assert.equal(hook.last().revision, 2);
});

test('ayni boyut yeniden bildirilince anahtar degismez', async () => {
  const hook = await renderHook(() => useTextSizeProbe(), {});
  await measure(hook, 64, 19);
  await measure(hook, 83, 24);
  const drawn = hook.renders.length;
  await measure(hook, 83, 24);
  assert.equal(hook.last().revision, 1);
  assert.ok(hook.renders.length <= drawn + 1);
});

test('yalnizca genislik ya da yukseklik degisse de fark edilir', async () => {
  const hook = await renderHook(() => useTextSizeProbe(), {});
  await measure(hook, 64, 19);
  await measure(hook, 66, 19);
  assert.equal(hook.last().revision, 1);
  await measure(hook, 66, 20);
  assert.equal(hook.last().revision, 2);
});

test('saglayici yokken (iOS, web) anahtar sabit kalir', async () => {
  const hook = await renderHook(() => useTextSizeKey(), {});
  await hook.rerender({});
  assert.deepEqual([...new Set(hook.renders)], [0]);
});
