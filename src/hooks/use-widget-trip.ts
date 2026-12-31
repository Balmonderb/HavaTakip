import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import type { widgetTimeline } from '@/lib/widget-data';
import { clearTripWidget, updateTripWidget } from '@/widgets/update';

/**
 * Widget'ta yolculuk olabilir mi: '1' olabilir, '0' yok, kayit yoksa bilinmiyor. Yolculugun kendisi
 * saklanmaz. Widget'a yalnizca bu dosya yazar.
 */
const STORAGE_KEY = 'widget-trip';

let onWidget = false;
/** Widget bosaltildi ama kayit yazilamadi: silme yeniden denenebilir, widget'ta yolculuk yoktur. */
let emptied = false;
let clears = 0;
/** Adimlar sirayla calisir; ilki kaydi okumaktir. */
let queue: Promise<unknown> | null = null;
const listeners = new Set<() => void>();

function show(next: boolean, isEmptied = false) {
  onWidget = next;
  emptied = isEmptied;
  listeners.forEach((listener) => listener());
}

async function save(note: '0' | '1'): Promise<boolean> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, note);
    return true;
  } catch (error) {
    console.warn('Widget bilgisi kaydedilemedi:', error);
    return false;
  }
}

/** Once widget bosaltilir: uygulama arada kapanirsa silme dugmesi bosuna gorunur, yolculuk gizli kalmaz. */
async function empty(): Promise<boolean> {
  if (!clearTripWidget()) {
    show(true, emptied);
    return false;
  }
  if (!(await save('0'))) {
    show(onWidget, true);
    return false;
  }
  show(false);
  return true;
}

async function readNote() {
  let note: string | null;
  try {
    note = await AsyncStorage.getItem(STORAGE_KEY);
  } catch (error) {
    console.warn('Widget bilgisi okunamadı:', error);
    show(true);
    return;
  }
  // Kayit yoksa (ilk acilis, yedekten donus) widget'ta ne oldugu bilinmez; bir kez bosaltilir.
  if (note === null) await empty();
  else show(note !== '0');
}

function enqueue<T>(step: () => T | Promise<T>): Promise<T> {
  queue ??= readNote();
  const result = queue.then(step);
  queue = result.catch(() => {});
  return result;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  queue ??= readNote();
  return () => {
    listeners.delete(listener);
  };
}

const getOnWidget = () => onWidget;
const getEmptied = () => emptied;

/** `onWidget`: silme dugmesi gerekir, widget'ta yolculuk olabilir. `emptied`: widget'in bos oldugu biliniyor. */
export function useWidgetTrip() {
  return {
    onWidget: useSyncExternalStore(subscribe, getOnWidget, getOnWidget),
    emptied: useSyncExternalStore(subscribe, getEmptied, getEmptied),
  };
}

/** Her silmede artar; tahmin ekrani planlamaya baslarken not eder. */
export const widgetClears = () => clears;

/** Yolculugu widget'a yazar; `clearsAtStart` alindiktan sonra gecmis silindiyse yazmaz. */
export function showTripOnWidget(
  timeline: ReturnType<typeof widgetTimeline>,
  clearsAtStart: number
): Promise<void> {
  return enqueue(async () => {
    if (clearsAtStart !== clears) return;
    const before = onWidget;
    if (!(await save('1'))) return;
    // Kayit surerken silindiyse yazilmaz; siradaki silme adimi kaydi '0' yapar.
    if (clearsAtStart !== clears) return;
    if (updateTripWidget(timeline)) show(true);
    // Yazilamadi (web, Expo Go, hata): widget'ta daha once yolculuk varsa hala oradadir, kayit '1' kalir.
    else if (!before) await save('0');
  });
}

/** Widget'i bosaltir; bekleyen yazmalar da gecersiz olur. Basarisizsa `false` doner. */
export function clearWidgetTrip(): Promise<boolean> {
  clears++;
  return enqueue(empty);
}
