import { useEffect, useRef, useState } from 'react';

import type { Plan } from '@/lib/departure';
import { RouteCache } from '@/lib/route-cache';
import { durationStatus, estimateDuration, type DurationFailure, type DurationStatus, type Estimate } from '@/lib/route-estimate';
import { hasTrafficRouter, type Avoid, type RouteStop } from '@/lib/routing';

export type RouteDuration =
  | Exclude<DurationStatus, { status: 'failed' }>
  | { status: 'failed'; error: unknown; retry: () => void };

/**
 * Uygulama boyunca paylasilir: plan kapatilip acilinca ya da saat geri alininca sure hemen
 * gosterilir. Alttaki rota istekleri de `fetchRouteCached` ile sonuc ekraniyla paylasilir.
 */
const cache = new RouteCache<Estimate>(hasTrafficRouter);

/** − / + basili tutulurken her adimda istek atilmasin diye saat oturunca sorulur. */
const DEBOUNCE_MS = 500;

/**
 * Plan bolumunde tahmini varisi / gereken cikisi gostermek icin rota suresi (sn), secilen saatteki
 * trafikle. Ne gosterilecegine ve istek gerekip gerekmedigine `durationStatus` karar verir.
 */
export function useRouteDuration(stops: RouteStop[] | null, avoid: Avoid[], plan: Plan): RouteDuration {
  const route = stops ? JSON.stringify([stops, avoid]) : null;
  const time = `${plan.mode}|${plan.date.getTime()}`;
  const [attempt, setAttempt] = useState(0);
  const [failure, setFailure] = useState<DurationFailure | null>(null);
  // Basarili sonuc onbellege yazilir; yeniden cizim icin sayac yeterli.
  const [, setLoaded] = useState(0);
  const status = durationStatus(route, time, attempt, route ? cache.get(route, time) : undefined, failure);

  // Istek, anahtarlari (route, time) degil o anki degerleri kullanir.
  const input = useRef({ stops, avoid, plan });
  useEffect(() => {
    input.current = { stops, avoid, plan };
  });

  const shouldFetch = status.fetch;
  useEffect(() => {
    if (!shouldFetch || route === null) return;
    let current = true;
    const timer = setTimeout(() => {
      const { stops: routeStops, avoid: routeAvoid, plan: routePlan } = input.current;
      if (!routeStops) return;
      estimateDuration(routeStops, routeAvoid, routePlan).then(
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
  }, [shouldFetch, route, time, attempt]);

  if (status.status === 'failed') {
    return { status: 'failed', error: status.error, retry: () => setAttempt((n) => n + 1) };
  }
  if (status.status === 'ready') return { status: 'ready', seconds: status.seconds };
  return { status: status.status };
}
