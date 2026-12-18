import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

const STORAGE_KEY = 'tutorial-seen';
/** Acilis ekrani (1,2 sn + 0,35 sn solma) bitince gosterilir. */
const FIRST_OPEN_DELAY_MS = 1700;

/** Rehber ilk acilista bir kez kendiliginden acilir; sonra yalnizca ? dugmesiyle. */
export function useTutorial(ready: boolean) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!ready) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((seen) => {
        if (!seen && !cancelled) timer = setTimeout(() => setOpen(true), FIRST_OPEN_DELAY_MS);
      })
      .catch((error) => console.warn('Rehber durumu okunamadı:', error));
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [ready]);

  function close() {
    setOpen(false);
    AsyncStorage.setItem(STORAGE_KEY, '1').catch((error) =>
      console.warn('Rehber durumu kaydedilemedi:', error)
    );
  }

  return { open, show: () => setOpen(true), close };
}
