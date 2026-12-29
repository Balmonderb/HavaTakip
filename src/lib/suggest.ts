import { planLimits } from './departure.ts';
import { SUGGEST_WINDOW_MS, type Trip, type TripPoint, type TripRequest } from './trip.ts';
import { isIncomplete, severityOf, weatherAt, type Severity, type Weather } from './weather.ts';

const STEP_MS = 30 * 60_000;
/** Tehlike en agir; tahmini olmayan nokta, belirsizligi azaltmak icin hafifce cezalandirilir. */
const WEIGHT: Record<Severity, number> = { good: 0, caution: 3, danger: 10, unknown: 1 };

export type Suggestion = { departure: Date; points: TripPoint[] };

const score = (points: TripPoint[]) => points.reduce((sum, point) => sum + WEIGHT[point.severity], 0);
const count = (points: TripPoint[], severity: Severity) => points.filter((p) => p.severity === severity).length;
const VALUES = ['precipitation', 'snowfall', 'gusts'] as const;

/** Secilen saatte bilinen bir deger adayda yok mu; tahmin hic yoksa ucu de yoktur. */
const losesValue = (candidate: Weather | null, chosen: Weather | null) =>
  isIncomplete(candidate) && VALUES.some((value) => candidate?.[value] == null && chosen?.[value] != null);

/**
 * Eksik veri "daha iyi hava" gibi gorunmesin: hicbir noktada secilen saatte bilinen bir deger
 * kaybolamaz (eksik baska noktaya ya da baska degere kayamaz), bilinmeyen nokta sayisi da artamaz.
 */
const knowsLess = (candidate: TripPoint[], chosen: TripPoint[]) =>
  count(candidate, 'unknown') > count(chosen, 'unknown') ||
  candidate.some((point, i) => losesValue(point.weather, chosen[i].weather));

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
 * secilen saate en yakin olan kazanir. Secilen saatte bilinen bir degerin eksik oldugu saat onerilmez.
 *
 * `latest` verilirse ondan sonraki saatler onerilmez (plan bolumunun ust siniri). Varisa gore
 * planlanan yolculukta hedefe yetismeyen saat de onerilmez; hedef zaten kaciyorsa oneri yoktur.
 */
export function suggestDeparture(trip: Trip, now = Date.now(), latest = Infinity): Suggestion | null {
  if (!trip.forecast || trip.late) return null;
  if (trip.arriveBy) {
    const first = trip.latestDeparture?.getTime() ?? Infinity;
    latest = Math.min(latest, trip.arriveBy.getTime() - trip.duration * 1000, first);
  }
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

/** Oneri yoksa gosterilecek metin; varis saatiyle aranmissa zamaninda varmaktan soz eder. */
export const noSuggestionKey = (trip: Trip): 'none' | 'noneArrive' => (trip.arriveBy ? 'noneArrive' : 'none');

/**
 * Varisa gore onerilen saat uygulaninca form "cikis saati" moduna gecer. Hedef varis unutulmasin:
 * ayni rota ve secili saatle yeniden oneri istenirse gec birakan saat yine onerilmez.
 *
 * `latest`: varisa gore ilk hesaplanan kalkis. Trafikli serviste sure saate gore degisir; uygulanan
 * saatteki daha kisa sureyle bulunan sinir gec birakabilir, bu yuzden oneri `latest`i de asamaz.
 */
export type ArrivalTarget = { route: string; departure: number; arrival: number; latest: number };

const routeOf = ({ origin, destination, via, avoid = [] }: TripRequest) =>
  JSON.stringify([origin, destination, via, avoid]);

/** `trip`: onerinin arandigi yolculuk; varis hedefi yoksa null. */
export const arrivalTarget = (request: TripRequest, departure: Date, trip: Trip): ArrivalTarget | null =>
  trip.arriveBy
    ? {
        route: routeOf(request),
        departure: departure.getTime(),
        arrival: trip.arriveBy.getTime(),
        // Saklanan hedefle aranmissa ilk kalkis tasinir; yoksa yolculugun kalkisi ilk hesaplanandir.
        latest: (trip.latestDeparture ?? trip.points[0].eta).getTime(),
      }
    : null;

/**
 * Rota hedefin saklandigi rotaysa ve kullanicinin sectigi saat hala uygulanan saatse yolculuga
 * hedef varisi ve ilk hesaplanan kalkisi ekler. `selected`: formdaki cikis saati secimi (ms); varis
 * ya da "hemen" modunda null. Istekteki kalkisa bakilmaz: secilen saat gecince form onu kendiliginden
 * ileri alir.
 */
export function withArrivalTarget(
  trip: Trip,
  request: TripRequest,
  selected: number | null,
  target: ArrivalTarget | null
): Trip {
  const same = target !== null && selected === target.departure && routeOf(request) === target.route;
  return same ? { ...trip, arriveBy: new Date(target.arrival), latestDeparture: new Date(target.latest) } : trip;
}

/**
 * Oneri bir sure acik kaldiysa kalkis saati plan bolumunun en erken saatinden once kalmis olabilir;
 * o zaman uygulanmaz (plan onu sessizce baska bir saate alirdi), yeniden aranir.
 */
export function suggestionExpired(departure: Date, forecastDays: number, now = new Date()): boolean {
  return departure < planLimits(forecastDays, now).min;
}
