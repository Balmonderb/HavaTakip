import type { LatLon } from './geo.ts';
import { request, UserError } from './http.ts';
import type { Language } from './strings.ts';

/** `query`: linkten yalnizca adiyla gelen yerde o ad (bkz. RouteStop). */
export type Place = LatLon & { name: string; query?: string };

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: Partial<
    Record<'name' | 'street' | 'housenumber' | 'district' | 'city' | 'state' | 'country', string>
  >;
};

function label({ properties: p }: PhotonFeature): string {
  const street = [p.street, p.housenumber].filter(Boolean).join(' ');
  return [...new Set([p.name, street, p.district, p.city, p.state, p.country].filter(Boolean))].join(', ');
}

/** OpenStreetMap verisiyle yer arama (Photon, anahtar gerektirmez). */
export async function searchPlaces(
  query: string,
  language: Language,
  signal?: AbortSignal
): Promise<Place[]> {
  // Photon Turkceyi ayri bir dil olarak sunmaz; "default" yerin kendi dilindeki adini verir.
  const lang = language === 'en' ? 'en' : 'default';
  const url = `https://photon.komoot.io/api/?limit=5&lang=${lang}&q=${encodeURIComponent(query)}`;
  const response = await request(url, { signal });
  if (!response.ok) throw new UserError('placeSearch');
  const { features } = (await response.json()) as { features: PhotonFeature[] };
  return features.map((feature) => ({
    name: label(feature),
    latitude: feature.geometry.coordinates[1],
    longitude: feature.geometry.coordinates[0],
  }));
}
