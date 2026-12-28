import type { LatLon, RouteStep } from './geo.ts';
import { request, UserError } from './http.ts';
import { RouteCache } from './route-cache.ts';

/** Haritalar'da secilen kacinma tercihleri. Google hepsini, Apple ucretli yol ve otoyolu
 * uygular; OSRM'in ucretsiz sunucusu `exclude` desteklemiyor. */
export type Avoid = 'tolls' | 'highways' | 'ferries';

/** `query`: linkte yalnizca adiyla gelen durak. Google bu adi kendisi arar, boylece
 * Google Haritalar'daki yerle ayni nokta kullanilir. */
export type RouteStop = LatLon & { query?: string };

export type Route = {
  steps: RouteStep[];
  distance: number;
  duration: number;
  source: 'google' | 'apple' | 'osrm';
};

/** iPhone'da Apple Haritalar'in rota motoru (MapKit); modules/apple-routing. */
export type AppleRouter = {
  route(
    stops: RouteStop[],
    options: { departure: number; avoidTolls: boolean; avoidHighways: boolean }
  ): Promise<{
    distance: number;
    duration: number;
    steps: { points: [number, number][]; distance: number; duration: number }[];
  }>;
};

let appleRouter: AppleRouter | null = null;

/** Uygulama acilirken cagrilir; yerel modul yoksa (Android, Expo Go, web) null kalir. */
export function setAppleRouter(router: AppleRouter | null) {
  appleRouter = router;
}

const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_ROUTES_API_KEY;

/** Trafigi bilen bir servis (Google ya da Apple) ayarli mi; degilse her rota OSRM'den gelir. */
export function hasTrafficRouter(): boolean {
  return Boolean(GOOGLE_KEY) || appleRouter !== null;
}

/** Bu cihazdaki ilk rota servisinin uygulayabildigi kacinma tercihleri (Apple once gelir). */
export function supportedAvoid(): Avoid[] {
  if (appleRouter) return ['tolls', 'highways'];
  return GOOGLE_KEY ? ['tolls', 'highways', 'ferries'] : [];
}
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

async function googleRoute(
  stops: RouteStop[],
  departure: Date,
  avoid: Avoid[],
  key: string
): Promise<Route> {
  const waypoint = ({ latitude, longitude, query }: RouteStop) =>
    query ? { address: query } : { location: { latLng: { latitude, longitude } } };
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
      routeModifiers: {
        avoidTolls: avoid.includes('tolls'),
        avoidHighways: avoid.includes('highways'),
        avoidFerries: avoid.includes('ferries'),
      },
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

async function appleRoute(
  router: AppleRouter,
  stops: RouteStop[],
  departure: Date,
  avoid: Avoid[]
): Promise<Route> {
  const route = await router.route(
    stops.map(({ latitude, longitude, query }) => ({ latitude, longitude, query })),
    {
      departure: departure.getTime(),
      avoidTolls: avoid.includes('tolls'),
      avoidHighways: avoid.includes('highways'),
    }
  );
  return {
    source: 'apple',
    distance: route.distance,
    duration: route.duration,
    steps: route.steps.map((step) => ({
      points: step.points.map(([latitude, longitude]) => ({ latitude, longitude })),
      distance: step.distance,
      duration: step.duration,
    })),
  };
}

/**
 * OSRM her noktayi ne kadar uzakta olursa olsun erisebildigi bir yola tasir (okyanus otesi dahil).
 * Bir durak kullanilan yoldan bundan uzaksa o noktaya aracla gidilemiyor sayilir.
 */
const MAX_SNAP_METERS = 25_000;

async function osrmRoute(stops: LatLon[]): Promise<Route> {
  const path = stops.map((stop) => `${stop.longitude},${stop.latitude}`).join(';');
  const response = await request(
    `https://router.project-osrm.org/route/v1/driving/${path}?overview=false&steps=true&geometries=geojson`
  );
  type OsrmStep = { geometry: LineString; distance: number; duration: number };
  type OsrmRoute = { distance: number; duration: number; legs: { steps: OsrmStep[] }[] };
  const body = (await response.json().catch(() => ({}))) as {
    code?: string;
    routes?: OsrmRoute[];
    /** Her durak icin, yola tasinma mesafesi (m). */
    waypoints?: { distance?: number }[];
  };
  const route = body.routes?.[0];
  if (!route) {
    throw new UserError(
      body.code === 'NoRoute' || body.code === 'NoSegment' ? 'noRoad' : 'routeService'
    );
  }
  if (body.waypoints?.some((waypoint) => (waypoint.distance ?? 0) > MAX_SNAP_METERS)) {
    throw new UserError('noRoad');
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

/**
 * Sirayla Apple Haritalar (iPhone, ucretsiz), Google (anahtar varsa, ucretli) ve OSRM denenir.
 * Apple once gelir ki iPhone'da ucretli Google istegi yalnizca Apple rota veremezse atilsin.
 */
export async function fetchRoute(
  stops: RouteStop[],
  departure: Date,
  avoid: Avoid[] = []
): Promise<Route> {
  let route: Route | undefined;
  if (appleRouter) {
    try {
      route = await appleRoute(appleRouter, stops, departure, avoid);
    } catch (error) {
      console.warn('Apple rotası alınamadı, Google deneniyor:', error);
    }
  }
  if (!route && GOOGLE_KEY) {
    try {
      route = await googleRoute(stops, departure, avoid, GOOGLE_KEY);
    } catch (error) {
      console.warn('Google rotası alınamadı, OSRM deneniyor:', error);
    }
  }
  route ??= await osrmRoute(stops);
  if (!(route.duration > 0)) throw new UserError('samePlace');
  return route;
}

/** Plan bolumu, oneri ve sonuc ekrani ayni rotayi ayni saat icin bir kez sorsun diye paylasilir. */
const routeCache = new RouteCache<Route>(hasTrafficRouter);

/** Paylasilan rota onbellegi degisince haber verir (`useSyncExternalStore` icin). */
export const subscribeRoutes = (listener: () => void) => routeCache.subscribe(listener);

/** Suren istekler (`rota|saat`): ayni istek bitmeden yeniden sorulursa ayni cevap beklenir. */
const pending = new Map<string, Promise<Route>>();

/** Onbellek anahtari: [duraklar + kacinma tercihleri, saat]. */
const cacheKey = (stops: RouteStop[], departure: Date, avoid: Avoid[]) =>
  [JSON.stringify([stops, avoid]), String(departure.getTime())] as const;

/** Onbellekteki rota (varsa); hic istek atmaz. Plan bolumu sureyi cizerken buna bakar. */
export function peekRoute(stops: RouteStop[], departure: Date, avoid: Avoid[] = []): Route | undefined {
  return routeCache.get(...cacheKey(stops, departure, avoid));
}

/**
 * `fetchRoute` ile ayni, ama ayni rota ve saat icin onbellekteki sonucu dondurur. Ayni istek hala
 * suruyorsa yenisi atilmaz, ona katilinir. Istek bitince (basari ya da hata) bekleyenlerden
 * silinir; hatalar saklanmaz, sonraki cagri yeniden sorar.
 */
export function fetchRouteCached(stops: RouteStop[], departure: Date, avoid: Avoid[] = []): Promise<Route> {
  const [key, time] = cacheKey(stops, departure, avoid);
  const cached = routeCache.get(key, time);
  if (cached) return Promise.resolve(cached);
  const id = `${key}|${time}`;
  const inFlight = pending.get(id);
  if (inFlight) return inFlight;
  const request = fetchRoute(stops, departure, avoid)
    .then((route) => {
      // Bu arada onbellek bosaltildiysa (clearRouteCache) eski sonuc yazilmaz.
      if (pending.get(id) === request) routeCache.set(key, time, route);
      return route;
    })
    .finally(() => {
      if (pending.get(id) === request) pending.delete(id);
    });
  pending.set(id, request);
  return request;
}

/** Testler icin: paylasilan rota onbellegini ve suren istekleri bosaltir. */
export function clearRouteCache() {
  routeCache.clear();
  pending.clear();
}
