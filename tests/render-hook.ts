import { createRequire, registerHooks } from 'node:module';

import { Window } from 'happy-dom';

const require = createRequire(import.meta.url);
const { transformSync } = require('@babel/core') as typeof import('@babel/core');

/** Uygulamada React Compiler'dan gecen kod (`app.json` `reactCompiler`): testte de derlenir. */
const COMPILED = new URL('../src/hooks/', import.meta.url).href;

/** babel-preset-expo'daki ayarlar; derlenemeyen kod testte sessizce atlanmaz, hata verir. */
function compile(source: string, filename: string) {
  const result = transformSync(source, {
    filename,
    babelrc: false,
    configFile: false,
    parserOpts: { plugins: ['typescript', 'jsx'] },
    plugins: [[require.resolve('babel-plugin-react-compiler'), { target: '19', panicThreshold: 'all_errors' }]],
  });
  if (!result?.code?.includes('react/compiler-runtime')) throw new Error(`React Compiler ${filename} dosyasini derlemedi`);
  return result.code;
}

/**
 * Hook testleri icin: `src/` icindeki `@/` yollarini Node'a tanitir, `src/hooks/` dosyalarini React
 * Compiler'dan gecirir ve hook'u gercek React ile cizer. Test, hook'u bu dosyadan sonra
 * `await import` ile yuklemelidir.
 */
registerHooks({
  resolve: (specifier, context, next) =>
    specifier.startsWith('@/')
      ? next(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context)
      : next(specifier, context),
  load: (url, context, next) => {
    const loaded = next(url, context);
    if (!url.startsWith(COMPILED) || loaded.source == null) return loaded;
    // Tipler derlemeden sonra Node tarafindan silinir (`module-typescript`).
    return { ...loaded, format: 'module-typescript', source: compile(String(loaded.source), new URL(url).pathname) };
  },
});

const window = new Window();
Object.assign(globalThis, { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true });

const { act, createElement } = await import('react');
const { createRoot } = await import('react-dom/client');

export { act };

/** `renders`: her cizimde hook'un dondurdugu deger, sirayla. */
export async function renderHook<P, R>(hook: (props: P) => R, initial: P) {
  const renders: R[] = [];
  function Probe({ props }: { props: P }) {
    renders.push(hook(props));
    return null;
  }
  const root = createRoot(document.createElement('div'));
  const rerender = (props: P) => act(async () => root.render(createElement(Probe, { props })));
  await rerender(initial);
  return { renders, last: () => renders[renders.length - 1], rerender, unmount: () => act(async () => root.unmount()) };
}
