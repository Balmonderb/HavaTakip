import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import type { Plan } from '@/lib/departure';
import { cachedEstimate, durationStatus, estimateDuration, type DurationFailure, type DurationStatus, type LastDuration } from '@/lib/route-estimate';
import { subscribeRoutes, type Avoid, type RouteStop } from '@/lib/routing';

export type RouteDuration =
  | Exclude<DurationStatus, { status: 'failed' }>
  | { status: 'failed'; error: unknown; retry: () => void };

/** − / + basili tutulurken her adimda istek atilmasin diye saat oturunca sorulur. */
const DEBOUNCE_MS = 500;

/**
 * Plan bolumunde tahmini varisi / gereken cikisi gostermek icin rota suresi (sn), secilen saatteki
 * trafikle. Sure sonuc ekraniyla paylasilan rota onbelleginden okunur (`cachedEstimate`): plan
 * kapatilip acilinca ya da saat geri alininca hemen gosterilir, tek bir sure / silme kurali vardir.
 * Onbellege baska yer (oneri, sonuc ekrani) yazinca da guncellenir.
 * Ne gosterilecegine ve istek gerekip gerekmedigine `durationStatus` karar verir. `now`, plan
 * bolumunun saati: cizim ve istek ayni anla ayni sorgulara karar verir.
 */
export function useRouteDuration(stops: RouteStop[] | null, avoid: Avoid[], plan: Plan, now: Date): RouteDuration {
  const route = stops ? JSON.stringify([stops, avoid]) : null;
  const time = `${plan.mode}|${plan.date.getTime()}`;
  const [attempt, setAttempt] = useState(0);
  const [failure, setFailure] = useState<DurationFailure | null>(null);
  // Yalnizca sayi (sn) okunur: onbellege baska bir rota yazilinca bu bolum bosuna cizilmez.
  // Kaydin suresi dolunca bildirim gelmez (`RouteCache.get` `Date.now()` ile bakar): ust bilesen
  // duzenli yeniden cizmeli (TripPlanner 15 sn'de bir), yoksa eski sure yenilenmeden kalir.
  const readCached = () => (stops ? cachedEstimate(stops, avoid, plan, now.getTime())?.seconds : undefined);
  const cached = useSyncExternalStore(subscribeRoutes, readCached, readCached);
  // Kaydin suresi dolunca yenisi gelene kadar gosterilecek sure. Onbellekte degil burada tutulur:
  // varis secildiyse yenileme iki istektir, ikincisinin saati ilkinin sonucuna gore degisir.
  const [last, setLast] = useState<LastDuration | null>(null);
  if (route !== null && cached !== undefined) {
    if (last?.route !== route || last.time !== time || last.seconds !== cached) setLast({ route, time, seconds: cached });
    // Sure geldi: bu saatin eski hatasi, kaydin suresi dolunca yeniden gorunmesin.
    if (failure?.route === route && failure.time === time) setFailure(null);
  }
  const status = durationStatus(route, time, attempt, cached, failure, last);

  // Istek, anahtarlari (route, time) degil o anki degerleri kullanir. `now` da son cizimden gelir
  // (saat okunmaz): istegin `now`i cizimdekinden yeni olamaz. Varis seciliyken istek ikinci sorguyu
  // atlarsa cizim de atlar; tersi olursa cizim ilk sorguyla hemen hazir olur.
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
      // Basarili sonucu `fetchRouteCached` onbellege yazar, cizimi `subscribeRoutes` tetikler.
      estimateDuration(routeStops, routeAvoid, routePlan, routeNow.getTime()).catch(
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
