import type { Language } from './strings.ts';

/** Ses tanima dili uygulama dilini izler. */
const SPEECH_LOCALES: Record<Language, string> = { tr: 'tr-TR', en: 'en-US' };

export const speechLocale = (language: Language): string => SPEECH_LOCALES[language];

/** Kullaniciya gosterilen sesli giris hatalari; metinleri `strings.ts` altinda `voice` icindedir. */
export type VoiceError = 'denied' | 'noMatch' | 'unavailable' | 'offline' | 'failed';

/**
 * Tanima servisinin hata kodunu kullaniciya gosterilecek hataya cevirir. Kullanici durdurduysa
 * (`aborted`) hata gosterilmez. `permissionGranted`: izin baslamadan once soruldu ve verildi
 * (iOS/Android). O durumda `not-allowed` izinden degil, ör. iOS'ta Siri ve Dikte kapali
 * oldugundan gelir; "izin verilmedi" denmez.
 */
export function voiceError(code: string, permissionGranted = false): VoiceError | null {
  switch (code) {
    case 'aborted':
      return null;
    case 'not-allowed':
      return permissionGranted ? 'unavailable' : 'denied';
    case 'no-speech':
    case 'speech-timeout':
      return 'noMatch';
    case 'service-not-allowed':
    case 'language-not-supported':
      return 'unavailable';
    case 'network':
      return 'offline';
    default:
      return 'failed';
  }
}

/** Sonuc olayindaki ilk (en olasi) metin; bos ya da yalnizca bosluksa null. */
export function transcriptOf(event: { results?: readonly { transcript?: string }[] }): string | null {
  const text = event.results?.[0]?.transcript?.trim();
  return text ? text : null;
}

/** Ayni anda tek bir kutunun dinlemesini saglayan kilit. Kilidi tutan kutu dinler; digerleri
 * kilit bosalana kadar baslayamaz. Arayuz `subscribe`/`owner` ile degisikligi izler. */
export function createVoiceLock() {
  let owner: string | null = null;
  const listeners = new Set<() => void>();
  const set = (next: string | null) => {
    if (owner === next) return;
    owner = next;
    for (const listener of listeners) listener();
  };
  return {
    owner: () => owner,
    /** Kilit bossa ya da zaten `id`'deyse alir ve true doner. */
    claim(id: string): boolean {
      if (owner !== null && owner !== id) return false;
      set(id);
      return true;
    },
    /** Yalnizca kilidi tutan birakabilir. */
    release(id: string) {
      if (owner === id) set(null);
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
