import type { Plan } from './departure.ts';
import { UserError } from './http.ts';
import { fetchRoute, type Avoid, type Route, type RouteStop } from './routing.ts';
import { routeArrivingBy } from './trip.ts';

export type Estimate = { seconds: number; source: Route['source'] };

/**
 * Plan bolumundeki yol suresi: sonuc ekraniyla ayni hesap. Cikis secildiyse o saatteki trafikle,
 * varis secildiyse `routeArrivingBy` ile (trafikli servislerde bulunan cikis saatiyle yeniden
 * sorulur). Gecmiste kalan cikis, sonuc ekranindaki gibi simdiye alinir.
 */
export async function estimateDuration(
  stops: RouteStop[],
  avoid: Avoid[],
  plan: Plan,
  now = Date.now(),
  fetch = fetchRoute
): Promise<Estimate> {
  const route =
    plan.mode === 'arrive'
      ? (await routeArrivingBy(stops, plan.date.getTime(), avoid, now, fetch)).route
      : await fetch(stops, new Date(Math.max(plan.date.getTime(), now)), avoid);
  return { seconds: route.duration, source: route.source };
}

const MAX_ENTRIES = 100;
/** Trafikli servis hata verip OSRM'e dusulduyse o sonuc kisa sure tutulur, sonra yeniden sorulur. */
export const FALLBACK_TTL_MS = 5 * 60_000;

type Entry = { estimate: Estimate; expires: number };

/**
 * Basarili tahminlerin onbellegi; plan kapatilip acilinca ya da saat geri alininca yeniden
 * (ucretli olabilen) rota istegi atilmaz. Yalnizca OSRM ayarliysa sure saate bagli degildir: tek
 * kayit o rotanin butun saatlerine yeter. Google / Apple ayarliyken gelen OSRM sonucu bir hatadan
 * sonraki yedektir: yalnizca o saat icin ve `FALLBACK_TTL_MS` boyunca tutulur ki servis duzelince
 * trafikli sure yeniden sorulsun. Hatalar saklanmaz.
 */
export class EstimateCache {
  private entries = new Map<string, Entry>();
  private hasTrafficRouter: () => boolean;
  private clock: () => number;

  constructor(hasTrafficRouter: () => boolean = () => false, clock: () => number = Date.now) {
    this.hasTrafficRouter = hasTrafficRouter;
    this.clock = clock;
  }

  get(route: string, time: string): Estimate | undefined {
    for (const key of [route, `${route}|${time}`]) {
      const entry = this.entries.get(key);
      if (!entry) continue;
      if (entry.expires > this.clock()) return entry.estimate;
      this.entries.delete(key);
    }
    return undefined;
  }

  set(route: string, time: string, estimate: Estimate) {
    const osrm = estimate.source === 'osrm';
    const fallback = osrm && this.hasTrafficRouter();
    const key = osrm && !fallback ? route : `${route}|${time}`;
    if (this.entries.size >= MAX_ENTRIES && !this.entries.has(key)) {
      this.entries.delete(this.entries.keys().next().value!);
    }
    this.entries.set(key, { estimate, expires: fallback ? this.clock() + FALLBACK_TTL_MS : Infinity });
  }
}

/** Yeniden denemenin ise yaramayacagi hatalar (ayni yer, yol yok); kendi mesajiyla gosterilir. */
export function isPermanentRouteError(error: unknown): error is UserError {
  return error instanceof UserError && (error.key === 'samePlace' || error.key === 'noRoad');
}
