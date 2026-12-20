import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { isLanguage, pickLanguage, STRINGS, type Language, type Strings } from '@/lib/strings';

const STORAGE_KEY = 'language';

type LanguageContextValue = {
  language: Language;
  t: Strings;
  setLanguage: (language: Language) => void;
  /** Kayitli tercih okunana kadar false; acilis ekrani bunu bekler. */
  ready: boolean;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

/** Telefonun dil sirasindaki ilk desteklenen dil; hicbiri yoksa Ingilizce. */
const deviceLanguage = (): Language => pickLanguage(getLocales().map((locale) => locale.languageCode));

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(deviceLanguage);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        // Eski surumden kalan desteklenmeyen bir dil (ör. 'fr') yok sayilir, telefonun dili kalir.
        if (isLanguage(saved)) setLanguage(saved);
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
