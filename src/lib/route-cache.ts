/** Rota servisinin adi; onbellek kurali buna gore secilir. */
type Source = 'google' | 'apple' | 'osrm';

/** En fazla kayit; dolunca en eski kayit silinir (FIFO). */
export const MAX_ENTRIES = 20;
/** Trafikli sure (Google, Apple) bu kadar gecerli sayilir; sonra trafik yeniden sorulur. */
export const TRAFFIC_TTL_MS = 30 * 60_000;
/** Trafikli servis hata verip OSRM'e dusulduyse o sonuc kisa sure tutulur, sonra yeniden sorulur. */
export const FALLBACK_TTL_MS = 5 * 60_000;

type Entry<T> = { value: T; expires: number };

/**
 * Rota sonuclarinin (ya da onlardan cikan surelerin) onbellegi. `route` duraklar + kacinma
 * tercihleri, `time` saat anahtaridir.
 * - Yalnizca OSRM ayarliysa sure saate bagli degildir: tek kayit o rotanin butun saatlerine
 *   yeter, suresi dolmaz.
 * - Trafikli sonuc (Google, Apple) yalnizca o saat icin `TRAFFIC_TTL_MS` boyunca tutulur.
 * - Trafikli servis ayarliyken gelen OSRM sonucu bir hatadan sonraki yedektir: yalnizca o saat
 *   icin `FALLBACK_TTL_MS` boyunca tutulur ki servis duzelince trafikli sure yeniden sorulsun.
 * Hatalar saklanmaz.
 */
export class RouteCache<T extends { source: Source }> {
  private entries = new Map<string, Entry<T>>();
  private listeners = new Set<() => void>();
  private hasTrafficRouter: () => boolean;
  private clock: () => number;

  // `Date.now` cagri aninda okunur (referansi saklanmaz) ki testlerde sahte saat islesin.
  constructor(hasTrafficRouter: () => boolean = () => false, clock: () => number = () => Date.now()) {
    this.hasTrafficRouter = hasTrafficRouter;
    this.clock = clock;
  }

  get(route: string, time: string): T | undefined {
    for (const key of [route, `${route}|${time}`]) {
      const entry = this.entries.get(key);
      if (!entry) continue;
      if (entry.expires > this.clock()) return entry.value;
      this.entries.delete(key);
    }
    return undefined;
  }

  set(route: string, time: string, value: T) {
    const osrm = value.source === 'osrm';
    const fallback = osrm && this.hasTrafficRouter();
    const key = osrm && !fallback ? route : `${route}|${time}`;
    const ttl = !osrm ? TRAFFIC_TTL_MS : fallback ? FALLBACK_TTL_MS : Infinity;
    if (this.entries.size >= MAX_ENTRIES && !this.entries.has(key)) {
      this.entries.delete(this.entries.keys().next().value!);
    }
    this.entries.set(key, { value, expires: this.clock() + ttl });
    this.notify();
  }

  clear() {
    this.entries.clear();
    this.notify();
  }

  /**
   * Onbellege yazilinca ya da onbellek bosaltilinca cagrilir; donen fonksiyon dinlemeyi birakir.
   * Suresi dolan kayit haber vermez, sonraki `get` gormez.
   */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    for (const listener of this.listeners) listener();
  }
}
