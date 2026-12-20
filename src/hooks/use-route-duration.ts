import { useEffect, useRef, useState } from 'react';

import type { Plan } from '@/lib/departure';
import { cachedEstimate, durationStatus, estimateDuration, type DurationFailure, type DurationStatus } from '@/lib/route-estimate';
import type { Avoid, RouteStop } from '@/lib/routing';

export type RouteDuration =
  | Exclude<DurationStatus, { status: 'failed' }>
  | { status: 'failed'; error: unknown; retry: () => void };

/** − / + basili tutulurken her adimda istek atilmasin diye saat oturunca sorulur. */
const DEBOUNCE_MS = 500;

/**
 * Plan bolumunde tahmini varisi / gereken cikisi gostermek icin rota suresi (sn), secilen saatteki
 * trafikle. Sure sonuc ekraniyla paylasilan rota onbelleginden okunur (`cachedEstimate`): plan
 * kapatilip acilinca ya da saat geri alininca hemen gosterilir, tek bir sure / silme kurali vardir.
 * Ne gosterilecegine ve istek gerekip gerekmedigine `durationStatus` karar verir. `now`, plan
 * bolumunun saati: cizim ve istek ayni anla ayni sorgulara karar verir.
 */
export function useRouteDuration(stops: RouteStop[] | null, avoid: Avoid[], plan: Plan, now: Date): RouteDuration {
  // Cizim sirasinda degisebilen modul onbellegi (rota onbellegi) okunur; React Compiler bunu
  // girdilere bakip ezberlerse istek bitince sure gorunmez. Bu yuzden bu hook derlenmez.
  'use no memo';
  const route = stops ? JSON.stringify([stops, avoid]) : null;
  const time = `${plan.mode}|${plan.date.getTime()}`;
  const [attempt, setAttempt] = useState(0);
  const [failure, setFailure] = useState<DurationFailure | null>(null);
  // Basarili sonuc onbellege yazilir; yeniden cizim icin sayac yeterli.
  const [, setLoaded] = useState(0);
  const cached = stops ? cachedEstimate(stops, avoid, plan, now.getTime()) : undefined;
  const status = durationStatus(route, time, attempt, cached, failure);

  // Istek, anahtarlari (route, time) degil o anki degerleri kullanir.
  const input = useRef({ stops, avoid, plan, now });
  useEffect(() => {
    input.current = { stops, avoid, plan, now };
  });

  const shouldFetch = status.fetch;
  useEffect(() => {
    if (!shouldFetch || route === null) return;
    let current = true;
    const timer = setTimeout(() => {
      const { stops: routeStops, avoid: routeAvoid, plan: routePlan, now: routeNow } = input.current;
      if (!routeStops) return;
      // Sonuc rota onbellegine `fetchRouteCached` yazar; burada yalnizca yeniden cizilir.
      estimateDuration(routeStops, routeAvoid, routePlan, routeNow.getTime()).then(
        () => current && setLoaded((n) => n + 1),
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
