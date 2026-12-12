import type { LatLon } from './geo.ts';
import { request, UserError } from './http.ts';

export type Severity = 'good' | 'caution' | 'danger' | 'unknown';

export type Weather = {
  code: number;
  isDay: boolean;
  temperature: number;
  precipitation: number;
  precipitationProbability: number | null;
  snowfall: number;
  gusts: number;
  visibility: number | null;
};

/** Secilebilen gun sayisi. Open-Meteo 16 gun verir; kalani uzun yolculuklara pay. */
export const FORECAST_DAYS = 14;

const DAY_MS = 86_400_000;
const FIELDS = [
  'weather_code',
  'is_day',
  'temperature_2m',
  'precipitation',
  'precipitation_probability',
  'snowfall',
  'wind_gusts_10m',
  'visibility',
] as const;

type Hourly = { time: number[] } & Record<(typeof FIELDS)[number], (number | null)[]>;

export function weatherAt(hourly: Hourly, time: Date): Weather | null {
  const index = hourly.time.indexOf(Math.round(time.getTime() / 3_600_000) * 3600);
  const code = hourly.weather_code[index];
  const temperature = hourly.temperature_2m[index];
  if (code == null || temperature == null) return null;
  return {
    code,
    temperature,
    isDay: hourly.is_day[index] !== 0,
    precipitation: hourly.precipitation[index] ?? 0,
    precipitationProbability: hourly.precipitation_probability[index] ?? null,
    snowfall: hourly.snowfall[index] ?? 0,
    gusts: hourly.wind_gusts_10m[index] ?? 0,
    visibility: hourly.visibility[index] ?? null,
  };
}

/** Her nokta icin, o noktaya varis saatindeki tahmin. Tahmin araligi disinda null. */
export async function fetchWeather(points: (LatLon & { eta: Date })[]): Promise<(Weather | null)[]> {
  const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const limit = Date.now() + 15 * DAY_MS;
  const first = points[0].eta.getTime();
  const last = points[points.length - 1].eta.getTime() + 3_600_000;
  if (first > limit) return points.map(() => null);

  const query = [
    `latitude=${points.map((p) => p.latitude.toFixed(4)).join(',')}`,
    `longitude=${points.map((p) => p.longitude.toFixed(4)).join(',')}`,
    `hourly=${FIELDS.join(',')}`,
    'timeformat=unixtime&timezone=GMT',
    `start_date=${day(first)}&end_date=${day(Math.min(last, limit))}`,
  ].join('&');
  const response = await request(`https://api.open-meteo.com/v1/forecast?${query}`);
  if (!response.ok) throw new UserError('Hava durumu servisi şu anda yanıt vermiyor.');
  const body = (await response.json()) as { hourly: Hourly } | { hourly: Hourly }[];
  const locations = Array.isArray(body) ? body : [body];
  return points.map((point, i) => weatherAt(locations[i].hourly, point.eta));
}

/** Surus acisindan onem derecesi (WMO kodlari ve esik degerler). */
export function severityOf(weather: Weather | null): Severity {
  if (!weather) return 'unknown';
  const { code, gusts, visibility, snowfall, precipitation, temperature } = weather;
  if (
    [56, 57, 66, 67, 75, 82, 86, 95, 96, 99].includes(code) ||
    gusts >= 75 ||
    snowfall >= 1 ||
    (visibility !== null && visibility < 200)
  ) {
    return 'danger';
  }
  if (
    [45, 48, 63, 65, 71, 73, 77, 81, 85].includes(code) ||
    gusts >= 50 ||
    precipitation >= 1 ||
    (precipitation > 0 && temperature <= 2) ||
    (visibility !== null && visibility < 1000)
  ) {
    return 'caution';
  }
  return 'good';
}

export function describe(weather: Weather | null): { icon: string; text: string } {
  if (!weather) return { icon: '❔', text: 'Tahmin yok' };
  const { code, isDay } = weather;
  if (code === 0) return { icon: isDay ? '☀️' : '🌙', text: 'Açık' };
  if (code === 1) return { icon: isDay ? '🌤️' : '🌙', text: 'Az bulutlu' };
  if (code === 2) return { icon: isDay ? '⛅' : '☁️', text: 'Parçalı bulutlu' };
  if (code === 3) return { icon: '☁️', text: 'Kapalı' };
  if (code <= 48) return { icon: '🌫️', text: 'Sis' };
  if ([56, 57, 66, 67].includes(code)) return { icon: '🧊', text: 'Dondurucu yağmur' };
  if (code <= 55) return { icon: '🌦️', text: 'Çisenti' };
  if (code <= 65) return { icon: '🌧️', text: code === 65 ? 'Kuvvetli yağmur' : 'Yağmur' };
  if (code <= 77) return { icon: '🌨️', text: code === 75 ? 'Yoğun kar' : 'Kar' };
  if (code <= 82) return { icon: '🌧️', text: code === 82 ? 'Şiddetli sağanak' : 'Sağanak' };
  if (code <= 86) return { icon: '🌨️', text: 'Kar sağanağı' };
  return { icon: '⛈️', text: 'Gök gürültülü fırtına' };
}
