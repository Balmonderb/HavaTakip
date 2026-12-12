import type { LatLon, RouteStep } from './geo.ts';
import { request, UserError } from './http.ts';

export type Route = {
  steps: RouteStep[];
  distance: number;
  duration: number;
  source: 'google' | 'osrm';
};

const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_ROUTES_API_KEY;
const GOOGLE_FIELDS = [
  'routes.distanceMeters',
  'routes.duration',
  'routes.legs.steps.distanceMeters',
  'routes.legs.steps.staticDuration',
  'routes.legs.steps.polyline.geoJsonLinestring',
].join(',');

type LineString = { coordinates: [number, number][] };

const toPoints = (line: LineString): LatLon[] =>
  line.coordinates.map(([longitude, latitude]) => ({ latitude, longitude }));

async function googleRoute(stops: LatLon[], departure: Date, key: string): Promise<Route> {
  const waypoint = ({ latitude, longitude }: LatLon) => ({
    location: { latLng: { latitude, longitude } },
  });
  // Google gecmis bir kalkis saatini reddeder; "simdi" icin alan gonderilmez.
  const future = departure.getTime() > Date.now() + 60_000;
  const response = await request('https://routes.googleapis.com/directions/v2:computeRoutes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask': GOOGLE_FIELDS,
    },
    body: JSON.stringify({
      origin: waypoint(stops[0]),
      destination: waypoint(stops[stops.length - 1]),
      intermediates: stops.slice(1, -1).map((stop) => ({ ...waypoint(stop), via: true })),
      travelMode: 'DRIVE',
      routingPreference: 'TRAFFIC_AWARE',
      polylineEncoding: 'GEO_JSON_LINESTRING',
      ...(future && { departureTime: departure.toISOString() }),
    }),
  });
  if (!response.ok) throw new Error(`Google Routes: HTTP ${response.status}`);

  type GoogleStep = {
    distanceMeters?: number;
    staticDuration?: string;
    polyline: { geoJsonLinestring: LineString };
  };
  type GoogleRoute = {
    distanceMeters?: number;
    duration: string;
    legs: { steps?: GoogleStep[] }[];
  };
  const route = ((await response.json()) as { routes?: GoogleRoute[] }).routes?.[0];
  if (!route) throw new Error('Google Routes: rota yok');
  return {
    source: 'google',
    distance: route.distanceMeters ?? 0,
    duration: parseFloat(route.duration),
    steps: route.legs
      .flatMap((leg) => leg.steps ?? [])
      .map((step) => ({
        points: toPoints(step.polyline.geoJsonLinestring),
        distance: step.distanceMeters ?? 0,
        duration: parseFloat(step.staticDuration ?? '0'),
      })),
  };
}

async function osrmRoute(stops: LatLon[]): Promise<Route> {
  const path = stops.map((stop) => `${stop.longitude},${stop.latitude}`).join(';');
  const response = await request(
    `https://router.project-osrm.org/route/v1/driving/${path}?overview=false&steps=true&geometries=geojson`
  );
  type OsrmStep = { geometry: LineString; distance: number; duration: number };
  type OsrmRoute = { distance: number; duration: number; legs: { steps: OsrmStep[] }[] };
  const body = (await response.json().catch(() => ({}))) as { code?: string; routes?: OsrmRoute[] };
  const route = body.routes?.[0];
  if (!route) {
    throw new UserError(
      body.code === 'NoRoute' || body.code === 'NoSegment'
        ? 'Bu iki nokta arasında araçla gidilebilecek bir yol bulunamadı.'
        : 'Rota servisi şu anda yanıt vermiyor. Biraz sonra tekrar deneyin.'
    );
  }
  return {
    source: 'osrm',
    distance: route.distance,
    duration: route.duration,
    steps: route.legs
      .flatMap((leg) => leg.steps)
      .map((step) => ({
        points: toPoints(step.geometry),
        distance: step.distance,
        duration: step.duration,
      })),
  };
}

/** Anahtar varsa Google'dan, yoksa ya da Google basarisizsa OSRM'den rota alir. */
export async function fetchRoute(stops: LatLon[], departure: Date): Promise<Route> {
  let route: Route | undefined;
  if (GOOGLE_KEY) {
    try {
      route = await googleRoute(stops, departure, GOOGLE_KEY);
    } catch (error) {
      console.warn('Google rotası alınamadı, OSRM deneniyor:', error);
    }
  }
  route ??= await osrmRoute(stops);
  if (!(route.duration > 0)) throw new UserError('Başlangıç ve varış noktası aynı görünüyor.');
  return route;
}
