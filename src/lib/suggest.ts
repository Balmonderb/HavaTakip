import { planLimits } from './departure.ts';
import { SUGGEST_WINDOW_MS, type Trip, type TripPoint, type TripRequest } from './trip.ts';
import { isIncomplete, severityOf, weatherAt, type Severity } from './weather.ts';

const STEP_MS = 30 * 60_000;
/** Tehlike en agir; tahmini olmayan nokta, belirsizligi azaltmak icin hafifce cezalandirilir. */
const WEIGHT: Record<Severity, number> = { good: 0, caution: 3, danger: 10, unknown: 1 };

export type Suggestion = { departure: Date; points: TripPoint[] };

const score = (points: TripPoint[]) => points.reduce((sum, point) => sum + WEIGHT[point.severity], 0);
const count = (points: TripPoint[], severity: Severity) => points.filter((p) => p.severity === severity).length;
const incomplete = (points: TripPoint[]) => points.filter((p) => isIncomplete(p.weather)).length;

/**
 * Daha cok eksik veri, "daha iyi hava" gibi gorunmesin: bilinmeyen nokta sayisi da eksik tahminli
 * nokta sayisi da (dikkat / tehlike sayilanlar dahil) secilen saatinkini gecemez.
 */
const knowsLess = (candidate: TripPoint[], chosen: TripPoint[]) =>
  count(candidate, 'unknown') > count(chosen, 'unknown') || incomplete(candidate) > incomplete(chosen);

/** Ayni rota, baska kalkis saati: her noktanin varis saati kayar, tahmin eldeki veriden okunur. */
export function shiftTrip(trip: Trip, departure: number): TripPoint[] {
  const { hourly, offsets } = trip.forecast!;
  return trip.points.map((point, i) => {
    const eta = new Date(departure + offsets[i] * 1000);
    const weather = weatherAt(hourly[i], eta);
    return { ...point, eta, weather, severity: severityOf(weather) };
  });
}

/**
 * Secilen kalkisin ±3 saati icinde, yarim saatlik adimlarla en iyi havali kalkisi bulur.
 * Yalnizca tehlikeli ya da dikkat gerektiren nokta sayisi azaliyorsa onerir; esitlikte
 * secilen saate en yakin olan kazanir. Secilen saatten daha eksik tahminli saat onerilmez.
 *
 * `latest` verilirse ondan sonraki saatler onerilmez (plan bolumunun ust siniri). Varisa gore
 * planlanan yolculukta hedefe yetismeyen saat de onerilmez; hedef zaten kaciyorsa oneri yoktur.
 */
export function suggestDeparture(trip: Trip, now = Date.now(), latest = Infinity): Suggestion | null {
  if (!trip.forecast || trip.late) return null;
  if (trip.arriveBy) latest = Math.min(latest, trip.arriveBy.getTime() - trip.duration * 1000);
  const current = score(trip.points);
  if (current === 0) return null;

  const base = trip.points[0].eta.getTime();
  const grid = Math.ceil(base / STEP_MS) * STEP_MS;
  let best: (Suggestion & { score: number }) | null = null;
  for (let time = grid - SUGGEST_WINDOW_MS; time <= grid + SUGGEST_WINDOW_MS; time += STEP_MS) {
    if (time === base || time < now || time > latest) continue;
    const points = shiftTrip(trip, time);
    if (knowsLess(points, trip.points)) continue;
    const candidate = { departure: new Date(time), points, score: score(points) };
    const closer = best && Math.abs(time - base) < Math.abs(best.departure.getTime() - base);
    if (!best || candidate.score < best.score || (candidate.score === best.score && closer)) best = candidate;
  }
  if (!best || best.score >= current) return null;
  const fewerProblems =
    count(best.points, 'danger') < count(trip.points, 'danger') ||
    (count(best.points, 'danger') === count(trip.points, 'danger') &&
      count(best.points, 'caution') < count(trip.points, 'caution'));
  return fewerProblems ? { departure: best.departure, points: best.points } : null;
}

/**
 * Oneri yoksa gosterilecek metin. "Secilen saat en iyisi" yalnizca cikis saati secildiyse ve
 * tahmin tamsa soylenir.
 */
export function noSuggestionKey(trip: Trip): 'none' | 'noneArrive' | 'noneIncomplete' {
  if (trip.arriveBy) return 'noneArrive';
  return incomplete(trip.points) > 0 ? 'noneIncomplete' : 'none';
}

/**
 * Varisa gore onerilen saat uygulaninca form "cikis saati" moduna gecer. Hedef varis unutulmasin:
 * ayni rota ve ayni saatle yeniden oneri istenirse gec birakan saat yine onerilmez.
 */
export type ArrivalTarget = { route: string; departure: number; arrival: number };

const routeOf = ({ origin, destination, via, avoid = [] }: TripRequest) =>
  JSON.stringify([origin, destination, via, avoid]);

export const arrivalTarget = (request: TripRequest, departure: Date, arriveBy: Date): ArrivalTarget => ({
  route: routeOf(request),
  departure: departure.getTime(),
  arrival: arriveBy.getTime(),
});

/** Istek hedefin saklandigi rota ve saatle ayniysa yolculuga hedef varisi ekler. */
export function withArrivalTarget(trip: Trip, request: TripRequest, target: ArrivalTarget | null): Trip {
  const same =
    target !== null &&
    request.arrival === undefined &&
    request.departure === target.departure &&
    routeOf(request) === target.route;
  return same ? { ...trip, arriveBy: new Date(target.arrival) } : trip;
}

/**
 * Oneri bir sure acik kaldiysa kalkis saati plan bolumunun en erken saatinden once kalmis olabilir;
 * o zaman uygulanmaz (plan onu sessizce baska bir saate alirdi), yeniden aranir.
 */
export function suggestionExpired(departure: Date, forecastDays: number, now = new Date()): boolean {
  return departure < planLimits(forecastDays, now).min;
}
