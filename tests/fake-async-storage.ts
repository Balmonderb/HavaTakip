import { registerHooks } from 'node:module';

import type { widgetTimeline } from '../src/lib/widget-data.ts';

/**
 * Sahte AsyncStorage ve sahte widget. Hook'lar bu dosyayi gercek paketin ve `@/widgets/update`
 * dosyasinin yerine yukler. Test bu dosyayi `render-hook.ts`ten SONRA import etmelidir.
 */
const FAKED = ['@react-native-async-storage/async-storage', '@/widgets/update'];

registerHooks({
  resolve: (specifier, context, next) => next(FAKED.includes(specifier) ? import.meta.url : specifier, context),
});

/** Telefonda sakli veriler. */
export const stored = new Map<string, string>();
/** Yazma, silme ve widget islemleri, olus sirasiyla. */
export const log: string[] = [];
/** Widget'ta gorunen yolculugun basligi; bossa null. */
export const widget = { title: null as string | null, works: true };

type Operation = 'getItem' | 'setItem' | 'removeItem';
const failing = new Set<Operation>();
const waiting = new Map<Operation, Promise<void>>();

export function reset(data: Record<string, string> = {}) {
  stored.clear();
  Object.entries(data).forEach(([key, value]) => stored.set(key, value));
  log.length = 0;
  failing.clear();
  waiting.clear();
  widget.title = null;
  widget.works = true;
}

/** Bu islemin bundan sonraki cagrilari hata verir. */
export const fail = (operation: Operation) => failing.add(operation);

/** Bu islemin bundan sonraki cagrilari, donen fonksiyon cagrilana kadar bekler. */
export function hold(operation: Operation) {
  const { promise, resolve } = Promise.withResolvers<void>();
  waiting.set(operation, promise);
  return () => {
    waiting.delete(operation);
    resolve();
  };
}

/** Okunan deger, gercekte oldugu gibi, cagri anindaki degerdir. */
async function run<T>(operation: Operation, action: () => T): Promise<T> {
  if (failing.has(operation)) throw new Error(`${operation} calismadi`);
  const result = action();
  await waiting.get(operation);
  return result;
}

export default {
  getItem: (key: string) => run('getItem', () => stored.get(key) ?? null),
  setItem: (key: string, value: string) =>
    run('setItem', () => {
      stored.set(key, value);
      log.push(`${key}=${value}`);
    }),
  removeItem: (key: string) =>
    run('removeItem', () => {
      stored.delete(key);
      log.push(`${key} silindi`);
    }),
};

export function updateTripWidget(timeline: ReturnType<typeof widgetTimeline>) {
  if (!widget.works) return false;
  widget.title = timeline[0].props.title;
  log.push(`widget=${widget.title}`);
  return true;
}

export function clearTripWidget() {
  if (!widget.works) return false;
  widget.title = null;
  log.push('widget bosaltildi');
  return true;
}
