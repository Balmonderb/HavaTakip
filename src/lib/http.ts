import type { ErrorKey, Strings } from './strings.ts';

/** Kullaniciya gosterilebilecek hata; metni secili dile gore `errorMessage` uretir. */
export class UserError extends Error {
  key: ErrorKey;
  constructor(key: ErrorKey) {
    super(key);
    this.key = key;
  }
}

const TIMEOUT_MS = 20000;

let userAgent: string | null = null;

/** Servislere gonderilen kimlik: yalnizca uygulama adi ve (biliniyorsa) surumu. */
export const userAgentFor = (version?: string | null): string => (version ? `HavaTakip/${version}` : 'HavaTakip');

/**
 * Uygulama acilirken cagrilir; Photon, Android'in varsayilan kimligini (okhttp) reddediyor.
 * null "tarayici" demektir (web): tarayici kendi kimligini gonderir, ozel baslik OSRM'in CORS iznine takilir.
 */
export function setUserAgent(value: string | null) {
  userAgent = value;
}

/**
 * Her istek cerezsiz gider ve yaniti HTTP onbellegine yazilmaz. Telefonda Expo'nun fetch'i `cache`
 * secenegini yok sayar, bu yuzden baslik da gerekir; web'de baslik CORS iznine takilir, secenek yeter.
 * Kimlik, cagiran kendisininkini vermediyse eklenir.
 */
function withAppSettings(init: RequestInit): RequestInit {
  const settings: RequestInit = { ...init, credentials: 'omit', cache: 'no-store' };
  if (!userAgent) return settings;
  const headers = new Headers(init.headers);
  if (!headers.has('User-Agent')) headers.set('User-Agent', userAgent);
  headers.set('Cache-Control', 'no-store');
  return { ...settings, headers };
}

export async function request(url: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, TIMEOUT_MS);
  if (init.signal?.aborted) abort();
  init.signal?.addEventListener('abort', abort);
  try {
    return await fetch(url, { ...withAppSettings(init), signal: controller.signal });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new UserError('network');
  } finally {
    clearTimeout(timer);
    init.signal?.removeEventListener('abort', abort);
  }
}

export function errorMessage(error: unknown, t: Strings): string {
  return t.errors[error instanceof UserError ? error.key : 'unexpected'];
}
