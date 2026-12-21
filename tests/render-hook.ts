import { registerHooks } from 'node:module';

import { Window } from 'happy-dom';

/**
 * Hook testleri icin: `src/` icindeki `@/` yollarini Node'a tanitir ve hook'u gercek React ile
 * cizer. Test, hook'u bu dosyadan sonra `await import` ile yuklemelidir.
 */
registerHooks({
  resolve: (specifier, context, next) =>
    specifier.startsWith('@/')
      ? next(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context)
      : next(specifier, context),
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
