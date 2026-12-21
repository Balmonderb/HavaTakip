import { requireOptionalNativeModule } from 'expo';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';

import { useLanguage } from '@/hooks/use-language';
import { createVoiceLock, speechLocale, transcriptOf, voiceError, type VoiceError } from '@/lib/voice';

type Speech = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;

/** Web'de paket tarayicinin Web Speech API'sini kullanir; yerel modul yoktur ve izni tarayici
 * `start` sirasinda kendisi sorar. */
const inBrowser = Platform.OS === 'web';
/** iOS'ta `isRecognitionAvailable` uygulamanin degil telefonun diline bakar ve cevrimdisiyken
 * gecici olarak false olabilir; dugme yoklamadan gosterilir. */
const offerWithoutProbe = Platform.OS === 'ios';

/** Iptal edilen oturumun `end`'i bu sureden once gelmezse kilit yine de birakilir. */
const ABORT_GRACE_MS = 1500;

let cached: Speech | null | undefined;

/** Ses tanima modulu; bu derlemede ya da tarayicida kullanilamiyorsa null. */
function getSpeech(): Speech | null {
  if (cached !== undefined) return cached;
  cached = null;
  // Expo Go'da yerel modul yoktur ve paketi yuklemek bile hata verir; once varligina bakilir.
  if (!inBrowser && !requireOptionalNativeModule('ExpoSpeechRecognition')) return cached;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const speech = (require('expo-speech-recognition') as typeof import('expo-speech-recognition'))
      .ExpoSpeechRecognitionModule;
    // Android'de tanima servisi (ör. Google uygulamasi) yoksa, tarayici desteklemiyorsa false.
    // iOS'ta sorun olursa `start` hatasi "kullanilamiyor" olarak gosterilir.
    if (offerWithoutProbe || speech.isRecognitionAvailable()) cached = speech;
  } catch (error) {
    console.warn('Ses tanıma yüklenemedi:', error);
  }
  return cached;
}

/** Tanima servisi tekildir: ayni anda yalnizca bir kutu dinleyebilir. */
const lock = createVoiceLock();

/**
 * Tanimayi keser. `abort` sonrasi `error: aborted` ve `end` ortak tanima servisinden gec gelir;
 * o arada baska bir kutu (ya da ayni kutu) yeni oturum acarsa bu `end` onun oturumunu bitirirdi.
 * Bu yuzden kilit, `end` gelene kadar ayri bir adla tutulur ve mikrofonlar o sure kapali kalir.
 */
function abortAndRelease(speech: Speech, id: string) {
  const token = `${id}:abort`;
  lock.release(id);
  lock.claim(token);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const done = () => {
    subscription.remove();
    clearTimeout(timer);
    lock.release(token);
  };
  const subscription = speech.addListener('end', done);
  timer = setTimeout(done, ABORT_GRACE_MS);
  try {
    speech.abort();
  } catch (abortError) {
    console.warn('Ses tanıma durdurulamadı:', abortError);
    done();
  }
}

type Session = {
  subscriptions: { remove: () => void }[];
  started: boolean;
  /** Mikrofon izni baslamadan once soruldu ve verildi (web'de izni tarayici sorar). */
  permitted: boolean;
  /** Bir metin tanindi. */
  heard: boolean;
  /** Hata ya da "eslesme yok" geldi; ayrica "duyulmadi" denmez. */
  failed: boolean;
  /** Kullanici durdurdu; hic konusmadiysa "duyulmadi" denmez. */
  stopped: boolean;
};

export type VoiceInput = {
  /** Bu derlemede/cihazda sesli giris yoksa false; mikrofon dugmesi gizlenir. */
  available: boolean;
  /** Oturum acik (izin bekleniyor ya da dinleniyor); dugme "durdur" olur. */
  active: boolean;
  /** Tanima basladi; kullanici artik konusabilir. */
  listening: boolean;
  /** Baska bir kutu dinlerken true; bu kutunun dugmesi devre disi kalir. */
  busy: boolean;
  error: VoiceError | null;
  /** Dinlemeyi baslatir; dinliyorsa durdurur. */
  toggle: () => void;
  /** Gosterilen hatayi kaldirir (ör. kullanici yazmaya basladiginda). */
  clearError: () => void;
  /** Dinlemeyi sonuc beklemeden keser; kullanici yazinca ya da yer disaridan secilince gec gelen
   * bir sonucun secimi ezmemesi icin. Ekrandan cikinca ve dil degisince kendiliginden cagrilir. */
  cancel: () => void;
};

/**
 * Mikrofondan konusmayi metne cevirir. Taninan metin `onText` ile verilir (ara sonuclar dahil);
 * izin yalnizca kullanici mikrofona dokununca istenir.
 */
export function useVoiceInput(onText: (text: string) => void): VoiceInput {
  const { language } = useLanguage();
  const id = useId();
  const owner = useSyncExternalStore(lock.subscribe, lock.owner, lock.owner);
  const [phase, setPhase] = useState<'idle' | 'starting' | 'listening'>('idle');
  const [error, setError] = useState<VoiceError | null>(null);
  const session = useRef<Session | null>(null);
  // Dinleyiciler oturum boyunca yasar; her zaman en guncel `onText` cagrilsin.
  const onTextRef = useRef(onText);
  useEffect(() => {
    onTextRef.current = onText;
  }, [onText]);

  // Ekrandan cikinca (ör. `/result` acilinca; form Stack'te kalir ve kaldirilmaz) ya da kutu
  // kaldirilinca tanima iptal edilir. Dinleyiciler oturum boyunca yasar; hep en guncel `cancel`.
  const cancelRef = useRef(cancel);
  useEffect(() => {
    cancelRef.current = cancel;
  });
  useFocusEffect(
    useCallback(() => {
      const latest = cancelRef;
      return () => latest.current();
    }, [])
  );
  // Tanima dili baslarken secilir; dil degisirse eski dilde dinlemeye devam edilmez.
  useEffect(() => {
    cancelRef.current();
  }, [language]);

  function finish(active: Session) {
    if (session.current !== active) return;
    session.current = null;
    for (const subscription of active.subscriptions) subscription.remove();
    lock.release(id);
    setPhase('idle');
  }

  async function start(speech: Speech) {
    if (!lock.claim(id)) return;
    const active: Session = {
      subscriptions: [],
      started: false,
      permitted: false,
      heard: false,
      failed: false,
      stopped: false,
    };
    session.current = active;
    setError(null);
    // "Dinleniyor" yazisi tanima gercekten basladiginda (`start` olayi) gosterilir; izin penceresi
    // acikken konusulan ilk kelime kaybolmasin.
    setPhase('starting');

    // Web'de izni tarayici `start` sirasinda kendisi sorar; reddedilirse `not-allowed` gelir.
    if (!inBrowser) {
      try {
        const permission = await speech.requestPermissionsAsync();
        if (!permission.granted) {
          if (session.current === active) setError('denied');
          finish(active);
          return;
        }
        active.permitted = true;
      } catch (permissionError) {
        console.warn('Mikrofon izni istenemedi:', permissionError);
        if (session.current === active) setError('failed');
        finish(active);
        return;
      }
    }
    // Izin beklenirken durdurulduysa ya da kutu kaldirildiysa baslanmaz.
    if (session.current !== active) return;

    active.subscriptions.push(
      speech.addListener('start', () => setPhase('listening')),
      speech.addListener('result', (event) => {
        const text = transcriptOf(event);
        if (!text) return;
        active.heard = true;
        onTextRef.current(text);
      }),
      speech.addListener('nomatch', () => {
        // iOS 18 son sonuctan sonra da `nomatch` gonderir; durdurulduysa da gosterilmez.
        if (active.heard || active.stopped) return;
        active.failed = true;
        setError('noMatch');
      }),
      speech.addListener('error', (event) => {
        // Kullanici durdurdugunda (`aborted`) hata gosterilmez ama "duyulmadi" da denmez.
        active.failed = true;
        const key = voiceError(event.error, active.permitted);
        // Kullanici durdurduysa ya da metin zaten duyulduysa "duyulmadi" denmez (Android `stop`
        // sonrasi `no-speech` gonderir).
        if (key === 'noMatch' && (active.heard || active.stopped)) return;
        if (key) setError(key);
      }),
      speech.addListener('end', () => {
        if (!active.heard && !active.failed && !active.stopped) setError('noMatch');
        finish(active);
      }),
      // Uygulama arka plana gecerse dinleme kesilir. 'inactive' sayilmaz: iOS'ta izin penceresi ve
      // Denetim Merkezi de uygulamayi 'inactive' yapar.
      AppState.addEventListener('change', (state) => {
        if (state === 'background') cancel();
      })
    );
    try {
      speech.start({
        lang: speechLocale(language),
        interimResults: true,
        continuous: false,
        maxAlternatives: 1,
      });
      active.started = true;
    } catch (startError) {
      console.warn('Ses tanıma başlatılamadı:', startError);
      setError('failed');
      finish(active);
    }
  }

  function toggle() {
    const speech = getSpeech();
    if (!speech) return;
    const active = session.current;
    if (active) {
      // Konusma bittiyse son sonucu vermesi icin `stop`; izin bekleniyorsa oturum kapatilir.
      if (active.started) {
        active.stopped = true;
        speech.stop();
      } else finish(active);
      return;
    }
    void start(speech);
  }

  function cancel() {
    const active = session.current;
    if (!active) return;
    // Once dinleyiciler kaldirilir; boylece `abort` sonrasi gec gelen sonuc ya da hata islenmez.
    session.current = null;
    for (const subscription of active.subscriptions) subscription.remove();
    setPhase('idle');
    const speech = getSpeech();
    if (active.started && speech) abortAndRelease(speech, id);
    else lock.release(id);
  }

  return {
    available: getSpeech() !== null,
    active: phase !== 'idle',
    listening: phase === 'listening',
    busy: owner !== null && owner !== id,
    error,
    toggle,
    clearError: () => setError(null),
    cancel,
  };
}
