import { useEffect, useState } from 'react';

import type { Plan } from '@/lib/departure';
import { EstimateCache, estimateDuration } from '@/lib/route-estimate';
import { hasTrafficRouter, type Avoid, type RouteStop } from '@/lib/routing';

export type RouteDuration =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; seconds: number }
  | { status: 'failed'; error: unknown; retry: () => void };

/** Uygulama boyunca paylasilir: plan kapatilip acilinca ayni rota yeniden sorulmaz. */
const cache = new EstimateCache(hasTrafficRouter);

/** − / + basili tutulurken her adimda istek atilmasin diye saat oturunca sorulur. */
const DEBOUNCE_MS = 500;

/**
 * Plan bolumunde tahmini varisi / gereken cikisi gostermek icin rota suresi (sn), secilen saatteki
 * trafikle. Sonuclar onbellekte tutulur; hata onbellege girmez. Hata veren saate geri donulunce
 * kendiliginden yeniden sorulmaz, hata ve Yeniden dene gosterilir: `retry` ya da bolumu yeniden
 * acmak (bileseni yeniden kurmak) yeniden sorar. Boylece "hata" gorunurken arkada istek olmaz.
 */
export function useRouteDuration(stops: RouteStop[] | null, avoid: Avoid[], plan: Plan): RouteDuration {
  const route = stops ? JSON.stringify([stops, avoid]) : null;
  const time = `${plan.mode}|${plan.date.getTime()}`;
  const [attempt, setAttempt] = useState(0);
  const [failure, setFailure] = useState<{ route: string; time: string; attempt: number; error: unknown } | null>(null);
  // Basarili sonuc onbellege yazilir; yeniden cizim icin sayac yeterli.
  const [, setLoaded] = useState(0);
  const cached = route ? cache.get(route, time) : undefined;
  const failed =
    failure && failure.route === route && failure.time === time && failure.attempt === attempt ? failure : null;

  useEffect(() => {
    if (route === null || cached || failed) return;
    let current = true;
    const timer = setTimeout(() => {
      const [routeStops, routeAvoid] = JSON.parse(route) as [RouteStop[], Avoid[]];
      const [mode, date] = time.split('|');
      estimateDuration(routeStops, routeAvoid, { mode: mode as Plan['mode'], date: new Date(Number(date)) }).then(
        (estimate) => {
          cache.set(route, time, estimate);
          if (current) setLoaded((n) => n + 1);
        },
        (error: unknown) => current && setFailure({ route, time, attempt, error })
      );
    }, DEBOUNCE_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [route, time, cached, attempt, failed]);

  if (route === null) return { status: 'idle' };
  if (cached) return { status: 'ready', seconds: cached.seconds };
  if (failed) {
    return { status: 'failed', error: failed.error, retry: () => setAttempt((n) => n + 1) };
  }
  return { status: 'loading' };
}
