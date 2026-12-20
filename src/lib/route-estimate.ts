import type { Plan } from './departure.ts';
import { UserError } from './http.ts';
import { fetchRouteCached, type Avoid, type Route, type RouteStop } from './routing.ts';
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
  fetch = fetchRouteCached
): Promise<Estimate> {
  const route =
    plan.mode === 'arrive'
      ? (await routeArrivingBy(stops, plan.date.getTime(), avoid, now, fetch)).route
      : await fetch(stops, new Date(Math.max(plan.date.getTime(), now)), avoid);
  return { seconds: route.duration, source: route.source };
}

/** Plan bolumundeki surenin durumu (bkz. `durationStatus`). */
export type DurationStatus =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; seconds: number }
  | { status: 'failed'; error: unknown };

/** Son hata: hangi rota, hangi saat, kacinci denemede. */
export type DurationFailure = { route: string; time: string; attempt: number; error: unknown };

/**
 * Plan bolumundeki surenin durumu ve yeni istek gerekip gerekmedigi. Duraklar yoksa bos; onbellekte
 * varsa hazir; bu rota, saat ve denemede hata alindiysa hata (Yeniden dene `attempt`i artirana
 * kadar yeniden sorulmaz, hata gorunurken arkada istek olmaz); yoksa yukleniyor ve istek atilir.
 */
export function durationStatus(
  route: string | null,
  time: string,
  attempt: number,
  cached: Estimate | undefined,
  failure: DurationFailure | null
): DurationStatus & { fetch: boolean } {
  if (route === null) return { status: 'idle', fetch: false };
  if (cached) return { status: 'ready', seconds: cached.seconds, fetch: false };
  if (failure && failure.route === route && failure.time === time && failure.attempt === attempt) {
    return { status: 'failed', error: failure.error, fetch: false };
  }
  return { status: 'loading', fetch: true };
}

/** Yeniden denemenin ise yaramayacagi hatalar (ayni yer, yol yok); kendi mesajiyla gosterilir. */
export function isPermanentRouteError(error: unknown): error is UserError {
  return error instanceof UserError && (error.key === 'samePlace' || error.key === 'noRoad');
}
