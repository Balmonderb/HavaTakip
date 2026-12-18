import type { LatLon } from './geo.ts';
import type { Place } from './places.ts';
import type { Avoid } from './routing.ts';

/** Son aramalarda saklanan yolculuk: yerler ve tercihler, zaman haric (her seferinde yeniden secilir). */
export type RecentTrip = {
  origin: Place;
  destination: Place;
  via: (LatLon & { query?: string })[];
  avoid: Avoid[];
};

export const MAX_RECENT = 3;

const key = ({ origin, destination, via }: RecentTrip) =>
  [origin, ...via, destination].map((p) => `${p.latitude.toFixed(4)},${p.longitude.toFixed(4)}`).join(';');

/** Yeni aramayi basa ekler; ayni rota tekrar aranirsa eskisi silinir, en fazla 3 tutulur. */
export function addRecent(list: RecentTrip[], trip: RecentTrip): RecentTrip[] {
  return [trip, ...list.filter((item) => key(item) !== key(trip))].slice(0, MAX_RECENT);
}

/** Kayittan okunan veriyi dogrular; bozuk ya da eski bicimli kayitlar atlanir. */
export function parseRecent(json: string | null): RecentTrip[] {
  try {
    const value = JSON.parse(json ?? '[]') as unknown;
    if (!Array.isArray(value)) return [];
    const isPlace = (p: unknown): p is Place =>
      typeof p === 'object' && p !== null &&
      typeof (p as Place).latitude === 'number' && typeof (p as Place).longitude === 'number' &&
      typeof (p as Place).name === 'string';
    return value
      .filter((item): item is RecentTrip => isPlace(item?.origin) && isPlace(item?.destination) && Array.isArray(item?.via))
      .map((item) => ({ ...item, avoid: Array.isArray(item.avoid) ? item.avoid : [] }))
      .slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}
