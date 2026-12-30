import { existsSync, readFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';

import type { ReactNode } from 'react';
import ts from 'typescript';

import { act } from './render-hook.ts';

/**
 * Ekran testleri icin: `src/` icindeki gercek ekranlari, bilesenleri ve hook'lari gercek React ile
 * cizer. Yalnizca telefona ait olanlar sahtedir ve hepsi bu dosyadadir. Gorunus, dokunma alani, gercek
 * pencere ve ekran okuyucu burada sinanmaz; onlar cihazda denenir.
 * Kayit ve widget icin test `fake-async-storage.ts`i de import etmelidir.
 */
const FAKED = [
  'react-native',
  'react-native-safe-area-context',
  'expo-router',
  'expo-status-bar',
  'expo-localization',
  '@/global.css',
  // Renkler. `render-hook.ts` bu iki dosyada derlenecek bir sey bulamaz ve hata verir.
  '@/hooks/use-color-scheme',
  '@/hooks/use-theme',
  // Gecmisi silmekle ilgisi olmayan, haritaya, aga ya da baska paketlere bagli parcalar bos cizilir.
  '@/components/feedback-button',
  '@/components/place-input',
  '@/components/privacy-link',
  '@/components/route-map',
  '@/components/suggest-button',
  '@/components/trip-planner',
];

const require = createRequire(import.meta.url);
const { transformSync } = require('@babel/core') as typeof import('@babel/core');

/** Uygulamadaki gibi: derlenebilen bilesen React Compiler'dan gecer, derlenemeyen oldugu gibi kalir. */
function compileTsx(url: URL): string {
  const compiled = transformSync(readFileSync(url, 'utf8'), {
    filename: url.pathname,
    babelrc: false,
    configFile: false,
    parserOpts: { plugins: ['typescript', 'jsx'] },
    plugins: [[require.resolve('babel-plugin-react-compiler'), { target: '19', panicThreshold: 'none' }]],
  });
  return ts.transpileModule(compiled?.code ?? '', {
    fileName: url.pathname,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext },
  }).outputText;
}

registerHooks({
  resolve(specifier, context, next) {
    if (FAKED.includes(specifier)) return next(import.meta.url, context);
    // Widget'i `fake-async-storage.ts` karsilar.
    if (!specifier.startsWith('@/') || specifier === '@/widgets/update') return next(specifier, context);
    const base = new URL(`../src/${specifier.slice(2)}`, import.meta.url).href;
    const file = existsSync(new URL(`${base}.tsx`)) ? `${base}.tsx` : `${base}.ts`;
    // `openApp` numarasi ice dogru tasinir. `src/lib/` tek kopyadir: orada goreli import'lar numarasizdir.
    const copy = specifier.startsWith('@/lib/') ? '' : new URL(context.parentURL ?? import.meta.url).search;
    return next(file + copy, context);
  },
  load(url, context, next) {
    if (!url.startsWith('file:') || !new URL(url).pathname.endsWith('.tsx')) return next(url, context);
    return { format: 'module', shortCircuit: true, source: compileTsx(new URL(url)) };
  },
});

const { createElement, useEffect } = await import('react');
const { createRoot } = await import('react-dom/client');

type Props = Record<string, unknown> & { children?: ReactNode };

/** Cizilen her ogenin son `props` degeri. */
const drawn = new WeakMap<Element, Props>();

/** Telefon ogesinin yerine bir `div`: `testID` ile bulunur, dokunma isleyicileri `drawn`dan okunur. */
const host = (kind: string) =>
  function Host({ children, ...props }: Props) {
    return createElement(
      'div',
      {
        'data-kind': kind,
        'data-testid': props.testID as string | undefined,
        ref: (node: Element | null) => {
          if (node) drawn.set(node, props);
        },
      },
      children
    );
  };
const nothing = () => null;

// react-native
export const View = host('View');
export const Text = host('Text');
export const TextInput = host('TextInput');
export const ScrollView = host('ScrollView');
export const Pressable = host('Pressable');
export const ActivityIndicator = host('ActivityIndicator');
const OpenModal = host('Modal');
export const Modal = (props: Props) => (props.visible ? createElement(OpenModal, props) : null);
export const FlatList = ({ ListHeaderComponent }: { ListHeaderComponent: ReactNode }) => ListHeaderComponent;
export const StyleSheet = { create: <T>(styles: T) => styles, absoluteFill: {}, hairlineWidth: 1 };
export const Platform = {
  OS: 'android' as 'android' | 'ios',
  select: <T>(options: Record<string, T>) => options[Platform.OS] ?? options.default,
};
export const useColorScheme = () => 'light';
export const useTheme = () => ({});
export const useWindowDimensions = () => ({ width: 400, height: 800, scale: 2, fontScale: 1 });
/** iOS'ta VoiceOver'a gonderilen duyurular. */
export const announced: string[] = [];
export const AccessibilityInfo = { announceForAccessibility: (message: string) => announced.push(message) };
export const Share = { share: async () => {} };

// Diger paketler
export const useSafeAreaInsets = () => ({ top: 0, bottom: 0, left: 0, right: 0 });
export const StatusBar = { setStyle: nothing };
export const getLocales = () => [{ languageCode: 'tr' }];
export const router = { params: {} as Record<string, string> };
export const useRouter = () => ({ push: nothing });
export const useLocalSearchParams = () => router.params;

// Bos cizilen bilesenler
export { nothing as FeedbackButton, nothing as PlaceInput, nothing as PrivacyLink };
export { nothing as RouteMap, nothing as SuggestButton, nothing as TripPlanner };

/** `action`i calistirir, baslattigi isleri ve cizimleri tamamlar. */
export const settle = (action: () => unknown = nothing) =>
  act(async () => {
    action();
    await new Promise(setImmediate);
  });

let copies = 0;

/** Uygulamayi yeniden acar: hook'larin modulde tuttugu durum sifirdan baslar, telefondaki kayit kalir. */
export async function openApp() {
  const copy = `?n=${++copies}`;
  const load = (path: string) => import(`../src/${path}${copy}`);
  const { LanguageProvider, useLanguage } = (await load('hooks/use-language.tsx')) as typeof import('../src/hooks/use-language.tsx');
  const widgetTrip = (await load('hooks/use-widget-trip.ts')) as typeof import('../src/hooks/use-widget-trip.ts');
  let language: ReturnType<typeof useLanguage>;

  async function open(path: 'app/index.tsx' | 'app/result.tsx') {
    const { default: Screen } = (await load(path)) as { default: () => ReactNode };
    function Shell() {
      const current = useLanguage();
      useEffect(() => {
        language = current;
      });
      return createElement(Screen);
    }
    const container = document.createElement('div');
    const root = createRoot(container);
    await act(async () => root.render(createElement(LanguageProvider, null, createElement(Shell))));

    const all = (selector: string) => [...container.querySelectorAll(selector)];
    const one = (selector: string) => {
      const found = all(selector);
      if (found.length !== 1) throw new Error(`${selector}: 1 oge beklenirken ${found.length} bulundu`);
      return found[0];
    };
    // Telefondaki gibi isleyicinin bitmesi beklenmez; bekletilmeyen (`hold`) isler yine de tamamlanir.
    const call = (selector: string, handler: string) => {
      const props = drawn.get(one(selector));
      if (props?.disabled) throw new Error(`${selector}: kapali dugmeye basilamaz`);
      const action = props?.[handler];
      return settle(() => typeof action === 'function' && action());
    };
    return {
      has: (testID: string) => all(`[data-testid="${testID}"]`).length > 0,
      text: () => container.textContent ?? '',
      textOf: (testID: string) => one(`[data-testid="${testID}"]`).textContent,
      press: (testID: string) => call(`[data-testid="${testID}"]`, 'onPress'),
      /** iOS ekran okuyucusuyla etkinlestirme: `onAccessibilityTap`. */
      accessibilityTap: (testID: string) => call(`[data-testid="${testID}"]`, 'onAccessibilityTap'),
      /** Android geri tusu: acik pencerenin `onRequestClose`u. */
      back: () => call('[data-kind="Modal"]', 'onRequestClose'),
      close: () => act(async () => root.unmount()),
    };
  }

  return { ...widgetTrip, open, setLanguage: (code: 'tr' | 'en' | 'es') => act(async () => language.setLanguage(code)) };
}
