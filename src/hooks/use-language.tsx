import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { STRINGS, type Language, type Strings } from '@/lib/strings';

const STORAGE_KEY = 'language';

type LanguageContextValue = {
  language: Language;
  t: Strings;
  setLanguage: (language: Language) => void;
  /** Kayitli tercih okunana kadar false; acilis ekrani bunu bekler. */
  ready: boolean;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

const deviceLanguage = (): Language => (getLocales()[0]?.languageCode === 'tr' ? 'tr' : 'en');

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(deviceLanguage);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved === 'tr' || saved === 'en') setLanguage(saved);
      })
      .catch((error) => console.warn('Dil tercihi okunamadı:', error))
      .finally(() => setReady(true));
  }, []);

  function choose(next: Language) {
    setLanguage(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch((error) =>
      console.warn('Dil tercihi kaydedilemedi:', error)
    );
  }

  return (
    <LanguageContext value={{ language, t: STRINGS[language], setLanguage: choose, ready }}>
      {children}
    </LanguageContext>
  );
}

export function useLanguage(): LanguageContextValue {
  const value = use(LanguageContext);
  if (!value) throw new Error('useLanguage, LanguageProvider içinde kullanılmalı');
  return value;
}
