import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { addRecent, parseRecent, type RecentTrip } from '@/lib/history';

const STORAGE_KEY = 'recent-trips';

// Liste butun ekranlarda ortaktir: her ekranin kendi kopyasi olsaydi, biri silinen aramalari geri yazabilirdi.
let list: RecentTrip[] = [];
/** Kayit okunamadi: liste bos gorunse de telefonda arama olabilir, silme dugmesi gerekir. */
let unread = false;
/** Her ekleme ve silmede artar; bu sirada suren bir okumanin sonucu atilir. */
let changes = 0;
let loaded = false;
const listeners = new Set<() => void>();

function show(next: RecentTrip[], isUnread = false) {
  list = next;
  unread = isUnread;
  listeners.forEach((listener) => listener());
}

async function load() {
  loaded = true;
  const atStart = changes;
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    if (atStart === changes) show(parseRecent(json));
  } catch (error) {
    console.warn('Son aramalar okunamadı:', error);
    if (atStart !== changes) return;
    loaded = false; // yeni bir abone (sonraki ekran ya da beliren silme dugmesi) yeniden dener
    show(list, true);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!loaded) void load();
  return () => {
    listeners.delete(listener);
  };
}

const getList = () => list;
const getUnread = () => unread;

function remember(trip: RecentTrip) {
  changes++;
  loaded = true; // kaydin uzerine yazilir, eskisini okumak gerekmez
  show(addRecent(list, trip));
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(list)).catch((error) =>
    console.warn('Son aramalar kaydedilemedi:', error)
  );
}

/** Listeyi hemen bosaltir. Telefondan silinemezse liste geri gelir ve `false` doner. */
async function clear(): Promise<boolean> {
  const previous = list;
  const mine = ++changes;
  show([], unread);
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
    if (mine === changes) {
      changes++; // silme surerken baslayan bir okumanin sonucu da atilir
      loaded = true;
      show([]);
    }
    return true;
  } catch (error) {
    console.warn('Son aramalar silinemedi:', error);
    if (mine === changes) {
      if (previous.length > 0) show(previous);
      else await load(); // ilk okuma bitmeden silinmek istendi: kayitta ne kaldigi bilinmiyor
    }
    return false;
  }
}

/** Son 3 arama; telefonda saklanir. `unread`: kayit okunamadi, telefonda arama olabilir. */
export function useRecentTrips() {
  const recent = useSyncExternalStore(subscribe, getList, getList);
  const mayBeStored = useSyncExternalStore(subscribe, getUnread, getUnread);
  return { recent, unread: mayBeStored, remember, clear };
}
