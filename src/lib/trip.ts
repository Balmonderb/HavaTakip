import { departureForArrival } from './departure.ts';
import { buildTimeline, sampleTimeline, splitAroundSamples, type LatLon } from './geo.ts';
import type { Place } from './places.ts';
import { fetchRouteCached, type Avoid, type Route, type RouteStop } from './routing.ts';
import { fetchHourly, severityOf, weatherAt, type Hourly, type Severity, type Weather } from './weather.ts';

/** Form ekranindan sonuc ekranina JSON olarak gecer. */
export type TripRequest = {
  origin: Place;
  destination: Place;
  via: (LatLon & { query?: string })[];
  /** Kalkis zamani (ms). `arrival` verilmisse yok sayilir, rotaya gore hesaplanir. */
  departure: number;
  /** En gec varis zamani (ms); "varisa gore planla" secildiyse. */
  arrival?: number;
  /** Linkten gelen kacinma tercihleri; eski kayitlarda yoktur. */
  avoid?: Avoid[];
};

const AVOIDS: unknown[] = ['tolls', 'highways', 'ferries'] satisfies Avoid[];
const MAX_TIME = Date.UTC(2100, 0, 1);

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const isWithin = (value: unknown, limit: number) => typeof value === 'number' && Math.abs(value) <= limit;
const isTime = (value: unknown) => typeof value === 'number' && value > 0 && value < MAX_TIME;
const isPoint = (value: unknown): value is Record<string, unknown> =>
  isObject(value) &&
  isWithin(value.latitude, 90) &&
  isWithin(value.longitude, 180) &&
  (value.query === undefined || typeof value.query === 'string');
const isPlace = (value: unknown) => isPoint(value) && typeof value.name === 'string';

/**
 * Sonuc ekraninin `trip` parametresini dogrular; gecersizse null. Parametre disaridan, herhangi bir
 * web sayfasindaki linkten gelebilir: `TripRequest`e eklenen her alan burada da denetlenmeli.
 */
export function parseTripRequest(param: unknown): TripRequest | null {
  if (typeof param !== 'string') return null;
  let trip: unknown;
  try {
    trip = JSON.parse(param);
  } catch {
    return null;
  }
  const valid =
    isObject(trip) &&
    isPlace(trip.origin) &&
    isPlace(trip.destination) &&
    Array.isArray(trip.via) &&
    trip.via.every(isPoint) &&
    isTime(trip.departure) &&
    (trip.arrival === undefined || isTime(trip.arrival)) &&
    (trip.avoid === undefined || (Array.isArray(trip.avoid) && trip.avoid.every((item) => AVOIDS.includes(item))));
  return valid ? (trip as TripRequest) : null;
}

export type TripPoint = LatLon & {
  eta: Date;
  distance: number;
  weather: Weather | null;
  severity: Severity;
  /** Rotanin bu noktanin tahminiyle boyanan parcasi. */
  path: LatLon[];
};

export type Trip = {
  points: TripPoint[];
  distance: number;
  duration: number;
  source: Route['source'];
  /** Varisa gore planlandiysa hedeflenen varis. */
  arriveBy?: Date;
  /** Saklanan varis hedefiyle gelir: ilk hesaplanan kalkis; oneri bundan sonraya gecemez (bkz. suggest.ts). */
  latestDeparture?: Date;
  /** Gereken kalkis saati gecmisse true; yolculuk simdi baslar ve varis gecikir. */
  late?: boolean;
  /**
   * Kalkisin ±3 saat cevresini kapsayan saatlik tahmin ve her noktanin kalkistan uzakligi (sn).
   * Baska kalkis saatlerini yeniden istek atmadan denemek icin (bkz. suggest.ts).
   */
  forecast?: { hourly: Hourly[]; offsets: number[] };
};

/** Onerilecek kalkis saatleri icin denenen aralik, kalkisin oncesi ve sonrasi. */
export const SUGGEST_WINDOW_MS = 3 * 3_600_000;

/**
 * Varis saatiyle gelen rotadan sonra ikinci sorgunun saati: trafikli serviste (Google, Apple) sure
 * kalkis saatine baglidir, bulunan kalkis gelecekteyse o saatle yeniden sorulur. Gerekmiyorsa null.
 */
export function arrivalRequeryTime(route: Route, arrival: number, now: number): number | null {
  const firstGuess = arrival - route.duration * 1000;
  return route.source !== 'osrm' && firstGuess > now ? firstGuess : null;
}

/**
 * Hedef varisa gore kalkis: once rota suresi ogrenilir, kalkis = varis - sure. Gerekirse bulunan
 * kalkisla bir kez daha sorulur (bkz. `arrivalRequeryTime`).
 */
export async function routeArrivingBy(
  stops: RouteStop[],
  arrival: number,
  avoid?: Avoid[],
  now = Date.now(),
  fetch = fetchRouteCached
) {
  let route = await fetch(stops, new Date(arrival), avoid);
  const requery = arrivalRequeryTime(route, arrival, now);
  if (requery !== null) route = await fetch(stops, new Date(requery), avoid);
  return { route, ...departureForArrival(arrival, route.duration, now) };
}

export async function planTrip(request: TripRequest, now = Date.now()): Promise<Trip> {
  const { origin, destination, via, arrival, avoid } = request;
  const stops = [origin, ...via, destination];
  const { route, departure, late } =
    arrival !== undefined
      ? await routeArrivingBy(stops, arrival, avoid, now)
      : { route: await fetchRouteCached(stops, new Date(request.departure), avoid), departure: request.departure, late: false };
  const timeline = buildTimeline(route.steps, route.duration);
  const samples = sampleTimeline(timeline).map((sample) => ({
    ...sample,
    eta: new Date(departure + sample.time * 1000),
  }));
  const lastEta = samples[samples.length - 1].eta.getTime();
  const hourly = await fetchHourly(samples, departure - SUGGEST_WINDOW_MS, lastEta + SUGGEST_WINDOW_MS);
  const weather = samples.map((sample, i) => (hourly ? weatherAt(hourly[i], sample.eta) : null));
  const paths = splitAroundSamples(timeline, samples);
  return {
    distance: route.distance,
    duration: route.duration,
    source: route.source,
    ...(arrival !== undefined && { arriveBy: new Date(arrival), late }),
    ...(hourly && { forecast: { hourly, offsets: samples.map((sample) => sample.time) } }),
    points: samples.map((sample, i) => ({
      latitude: sample.latitude,
      longitude: sample.longitude,
      eta: sample.eta,
      distance: sample.distance,
      weather: weather[i],
      severity: severityOf(weather[i]),
      path: paths[i],
    })),
  };
}
