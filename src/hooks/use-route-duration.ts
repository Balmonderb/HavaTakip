import { useEffect, useState } from 'react';

import { fetchRoute, type Avoid, type RouteStop } from '@/lib/routing';

export type RouteDuration =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; seconds: number }
  | { status: 'failed' };

/**
 * Plan bolumunde tahmini varisi / gereken cikisi gostermek icin rota suresi (sn). Duraklar ya da
 * kacinma tercihleri degisince bir kez sorulur; saat degisince yeniden sorulmaz. Sonuc ekrani
 * trafigi de hesaba katan kesin hesabi kendisi yapar.
 */
export function useRouteDuration(stops: RouteStop[] | null, avoid: Avoid[], enabled: boolean): RouteDuration {
  const key = enabled && stops ? JSON.stringify([stops, avoid]) : null;
  const [result, setResult] = useState<{ key: string; seconds: number | null } | null>(null);

  useEffect(() => {
    if (key === null) return;
    let current = true;
    const [routeStops, routeAvoid] = JSON.parse(key) as [RouteStop[], Avoid[]];
    fetchRoute(routeStops, new Date(), routeAvoid).then(
      (route) => current && setResult({ key, seconds: route.duration }),
      () => current && setResult({ key, seconds: null })
    );
    return () => {
      current = false;
    };
  }, [key]);

  if (key === null) return { status: 'idle' };
  if (result?.key !== key) return { status: 'loading' };
  return result.seconds === null ? { status: 'failed' } : { status: 'ready', seconds: result.seconds };
}
