import { buildTimeline, sampleTimeline, splitAroundSamples, type LatLon } from './geo.ts';
import type { Place } from './places.ts';
import { fetchRoute, type Route } from './routing.ts';
import { fetchWeather, severityOf, type Severity, type Weather } from './weather.ts';

/** Form ekranindan sonuc ekranina JSON olarak gecer. */
export type TripRequest = { origin: Place; destination: Place; via: LatLon[]; departure: number };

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
};

export async function planTrip({ origin, destination, via, departure }: TripRequest): Promise<Trip> {
  const route = await fetchRoute([origin, ...via, destination], new Date(departure));
  const timeline = buildTimeline(route.steps, route.duration);
  const samples = sampleTimeline(timeline).map((sample) => ({
    ...sample,
    eta: new Date(departure + sample.time * 1000),
  }));
  const weather = await fetchWeather(samples);
  const paths = splitAroundSamples(timeline, samples);
  return {
    distance: route.distance,
    duration: route.duration,
    source: route.source,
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
