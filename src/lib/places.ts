import type { LatLon } from './geo.ts';
import { request, UserError } from './http.ts';

export type Place = LatLon & { name: string };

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
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const url = `https://photon.komoot.io/api/?limit=5&lang=default&q=${encodeURIComponent(query)}`;
  const response = await request(url, { signal });
  if (!response.ok) throw new UserError('Yer araması şu anda yapılamıyor.');
  const { features } = (await response.json()) as { features: PhotonFeature[] };
  return features.map((feature) => ({
    name: label(feature),
    latitude: feature.geometry.coordinates[1],
    longitude: feature.geometry.coordinates[0],
  }));
}
