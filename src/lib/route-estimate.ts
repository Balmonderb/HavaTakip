import { tripTimeRequest, type Plan } from './departure.ts';
import { UserError } from './http.ts';
import { fetchRouteCached, peekRoute, type Avoid, type Route, type RouteStop } from './routing.ts';
import { arrivalRequeryTime, routeArrivingBy } from './trip.ts';

export type Estimate = { seconds: number; source: Route['source'] };

const toEstimate = (route: Route): Estimate => ({ seconds: route.duration, source: route.source });

/** Cikis secildiyse sorulan saat: sonuc ekranindaki gibi gecmisteyse simdiye (dakikaya) alinir. */
const departAt = (plan: Plan, now: number) =>
  new Date(tripTimeRequest({ timing: 'depart', date: plan.date }, new Date(now)).departure);

/**
 * Plan bolumundeki yol suresi: sonuc ekraniyla ayni hesap. Cikis secildiyse o saatteki trafikle,
 * varis secildiyse `routeArrivingBy` ile (trafikli servislerde bulunan cikis saatiyle yeniden
 * sorulur).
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
      : await fetch(stops, departAt(plan, now), avoid);
  return toEstimate(route);
}

/**
 * `estimateDuration`in onbellekten cevabi; hic istek atmaz. Ayni `now` ile ayni sorgulara bakar:
 * varis secildiyse once varis saati, gerekirse bulunan cikis saati. Biri eksikse undefined.
 */
export function cachedEstimate(
  stops: RouteStop[],
  avoid: Avoid[],
  plan: Plan,
  now: number,
  peek = peekRoute
): Estimate | undefined {
  if (plan.mode === 'depart') {
    const route = peek(stops, departAt(plan, now), avoid);
    return route && toEstimate(route);
  }
  const arrival = plan.date.getTime();
  const first = peek(stops, new Date(arrival), avoid);
  if (!first) return undefined;
  const requery = arrivalRequeryTime(first, arrival, now);
  const route = requery === null ? first : peek(stops, new Date(requery), avoid);
  return route && toEstimate(route);
}

/** Plan bolumundeki surenin durumu (bkz. `durationStatus`). */
export type DurationStatus =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; seconds: number }
  | { status: 'failed'; error: unknown };

/** Son hata: hangi rota, hangi saat, kacinci denemede. */
export type DurationFailure = { route: string; time: string; attempt: number; error: unknown };

/** En son gosterilen sure (sn) ve hangi rota, hangi saat icin oldugu. */
export type LastDuration = { route: string; time: string; seconds: number };

/**
 * Plan bolumundeki surenin durumu ve yeni istek gerekip gerekmedigi. `cached`: onbellekteki sure
 * (sn). Duraklar yoksa bos; onbellekte varsa hazir; bu rota, saat ve denemede hata alindiysa hata
 * (Yeniden dene `attempt`i artirana kadar yeniden sorulmaz, hata gorunurken arkada istek olmaz);
 * yoksa yukleniyor ve istek atilir.
 * Kaydin suresi dolduysa (`last` ayni rota ve saat icinse) yenisi gelene kadar eski sure gosterilir;
 * yenileme hata verirse hata gosterilir ve eski sureye donulmez.
 */
export function durationStatus(
  route: string | null,
  time: string,
  attempt: number,
  cached: number | undefined,
  failure: DurationFailure | null,
  last: LastDuration | null = null
): DurationStatus & { fetch: boolean } {
  if (route === null) return { status: 'idle', fetch: false };
  if (cached !== undefined) return { status: 'ready', seconds: cached, fetch: false };
  const failed = failure !== null && failure.route === route && failure.time === time;
  if (failed && failure.attempt === attempt) return { status: 'failed', error: failure.error, fetch: false };
  if (!failed && last !== null && last.route === route && last.time === time) {
    return { status: 'ready', seconds: last.seconds, fetch: true };
  }
  return { status: 'loading', fetch: true };
}

/** Yeniden denemenin ise yaramayacagi hatalar (ayni yer, yol yok); kendi mesajiyla gosterilir. */
export function isPermanentRouteError(error: unknown): error is UserError {
  return error instanceof UserError && (error.key === 'samePlace' || error.key === 'noRoad');
}
