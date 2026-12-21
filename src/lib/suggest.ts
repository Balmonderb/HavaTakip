import { planLimits } from './departure.ts';
import { SUGGEST_WINDOW_MS, type Trip, type TripPoint } from './trip.ts';
import { severityOf, weatherAt, type Severity } from './weather.ts';

const STEP_MS = 30 * 60_000;
/** Tehlike en agir; tahmini olmayan nokta, belirsizligi azaltmak icin hafifce cezalandirilir. */
const WEIGHT: Record<Severity, number> = { good: 0, caution: 3, danger: 10, unknown: 1 };

export type Suggestion = { departure: Date; points: TripPoint[] };

const score = (points: TripPoint[]) => points.reduce((sum, point) => sum + WEIGHT[point.severity], 0);
const count = (points: TripPoint[], severity: Severity) => points.filter((p) => p.severity === severity).length;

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
 * secilen saate en yakin olan kazanir.
 */
/** `latest` verilirse ondan sonraki saatler onerilmez (plan bolumunun ust siniri). */
export function suggestDeparture(trip: Trip, now = Date.now(), latest = Infinity): Suggestion | null {
  if (!trip.forecast) return null;
  const current = score(trip.points);
  if (current === 0) return null;

  const base = trip.points[0].eta.getTime();
  const grid = Math.ceil(base / STEP_MS) * STEP_MS;
  let best: (Suggestion & { score: number }) | null = null;
  for (let time = grid - SUGGEST_WINDOW_MS; time <= grid + SUGGEST_WINDOW_MS; time += STEP_MS) {
    if (time === base || time < now || time > latest) continue;
    const points = shiftTrip(trip, time);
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
 * Oneri bir sure acik kaldiysa kalkis saati plan bolumunun en erken saatinden once kalmis olabilir;
 * o zaman uygulanmaz (plan onu sessizce baska bir saate alirdi), yeniden aranir.
 */
export function suggestionExpired(departure: Date, forecastDays: number, now = new Date()): boolean {
  return departure < planLimits(forecastDays, now).min;
}
