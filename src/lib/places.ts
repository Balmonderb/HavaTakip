import { haversine, type LatLon } from './geo.ts';
import { request, UserError } from './http.ts';
import type { Language } from './strings.ts';

/** `query`: linkten yalnizca adiyla gelen yerde o ad (bkz. RouteStop). */
export type Place = LatLon & { name: string; query?: string };

/** Arama sonucu. `region` (il ya da eyalet) listede isaretlenir; yerin parcasi degildir. */
export type PlaceResult = { place: Place; region: boolean };

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: Partial<
    Record<
      'name' | 'street' | 'housenumber' | 'district' | 'city' | 'state' | 'country' | 'type' | 'osm_key' | 'osm_value',
      string
    >
  >;
};

function label({ properties: p }: PhotonFeature): string {
  const street = [p.street, p.housenumber].filter(Boolean).join(' ');
  return [...new Set([p.name, street, p.district, p.city, p.state, p.country].filter(Boolean))].join(', ');
}

/** Sehir ya da kasaba. Photon bazi sehir merkezlerini `district` turunde verir (orn. Izmir). */
const isCity = ({ properties: p }: PhotonFeature) =>
  p.type === 'city' || (p.osm_key === 'place' && ['city', 'town', 'village'].includes(p.osm_value ?? ''));

const isRegion = (feature: PhotonFeature) => feature.properties.type === 'state' && !isCity(feature);

/** "Izmir" ile "İzmir", "Aydin" ile "Aydın" ayni sayilir: servis dile gore ikisini de veriyor. */
const plain = (text = '') =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .toLowerCase();

const plainName = ({ properties }: PhotonFeature) => plain(properties.name);

/**
 * Sehir bu bolgenin icinde ve onunla ayni adli mi. Yalnizca ada bakilsaydi "California" eyaleti
 * baska yerdeki ayni adli bir kasabanin arkasina duserdi.
 */
const isNamesake = (city: PhotonFeature, region: PhotonFeature) =>
  isCity(city) &&
  plainName(city) === plainName(region) &&
  plain(city.properties.country) === plain(region.properties.country) &&
  plain(city.properties.state) === plainName(region);

/** Il ya da eyaleti, icindeki ayni adli ilk sehrin arkasina alir; diger sonuclarin sirasi degismez. */
function citiesFirst(features: PhotonFeature[]): PhotonFeature[] {
  const ordered = [...features];
  for (const region of features.filter(isRegion)) {
    const from = ordered.indexOf(region);
    const city = ordered.findIndex((other) => isNamesake(other, region));
    if (city > from) {
      ordered.splice(from, 1);
      // Bir oge cikarildigi icin `city` sirasi artik sehrin hemen arkasidir.
      ordered.splice(city, 0, region);
    }
  }
  return ordered;
}

/** Ayni metinli iki sonuc bu mesafeden yakinsa ayni yerdir. */
const SAME_PLACE_METERS = 1000;

const withoutRepeats = (results: PlaceResult[]) =>
  results.filter(
    ({ place }, i) =>
      !results
        .slice(0, i)
        .some((earlier) => earlier.place.name === place.name && haversine(earlier.place, place) <= SAME_PLACE_METERS)
  );

/** OpenStreetMap verisiyle yer arama (Photon, anahtar gerektirmez). */
export async function searchPlaces(
  query: string,
  language: Language,
  signal?: AbortSignal
): Promise<PlaceResult[]> {
  // Photon Turkceyi ayri bir dil olarak sunmaz; "default" yerin kendi dilindeki adini verir.
  const lang = language === 'en' ? 'en' : 'default';
  const url = `https://photon.komoot.io/api/?limit=5&lang=${lang}&q=${encodeURIComponent(query)}`;
  const response = await request(url, { signal });
  if (!response.ok) throw new UserError('placeSearch');
  const { features } = (await response.json()) as { features: PhotonFeature[] };
  return withoutRepeats(
    citiesFirst(features).map((feature) => ({
      place: {
        name: label(feature),
        latitude: feature.geometry.coordinates[1],
        longitude: feature.geometry.coordinates[0],
      },
      region: isRegion(feature),
    }))
  );
}
