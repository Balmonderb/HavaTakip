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

/**
 * Basarili tahminlerin onbellegi; plan kapatilip acilinca ya da saat geri alininca yeniden
 * (ucretli olabilen) rota istegi atilmaz. OSRM trafigi bilmez, suresi saate bagli degildir:
 * tek kayit o rotanin butun saatlerine yeter. Hatalar saklanmaz, sonraki denemede yeniden sorulur.
 */
export class EstimateCache {
  private entries = new Map<string, Estimate>();

  get(route: string, time: string): Estimate | undefined {
    return this.entries.get(route) ?? this.entries.get(`${route}|${time}`);
  }

  set(route: string, time: string, estimate: Estimate) {
    if (this.entries.size >= MAX_ENTRIES) this.entries.delete(this.entries.keys().next().value!);
    this.entries.set(estimate.source === 'osrm' ? route : `${route}|${time}`, estimate);
  }
}

/** Yeniden denemenin ise yaramayacagi hatalar (ayni yer, yol yok); kendi mesajiyla gosterilir. */
export function isPermanentRouteError(error: unknown): error is UserError {
  return error instanceof UserError && (error.key === 'samePlace' || error.key === 'noRoad');
}
