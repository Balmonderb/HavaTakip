import type { LatLon } from './geo.ts';
import { request, UserError } from './http.ts';
import type { WeatherKey } from './strings.ts';

export type Severity = 'good' | 'caution' | 'danger' | 'unknown';

export type Weather = {
  code: number;
  isDay: boolean;
  temperature: number;
  /** `precipitation`, `snowfall`, `gusts`: serviste deger yoksa null (0 degil). */
  precipitation: number | null;
  precipitationProbability: number | null;
  snowfall: number | null;
  gusts: number | null;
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

export type Hourly = { time: number[] } & Record<(typeof FIELDS)[number], (number | null)[]>;

export function weatherAt(hourly: Hourly, time: Date): Weather | null {
  const index = hourly.time.indexOf(Math.round(time.getTime() / 3_600_000) * 3600);
  const code = hourly.weather_code[index];
  const temperature = hourly.temperature_2m[index];
  if (code == null || temperature == null) return null;
  return {
    code,
    temperature,
    isDay: hourly.is_day[index] !== 0,
    precipitation: hourly.precipitation[index] ?? null,
    precipitationProbability: hourly.precipitation_probability[index] ?? null,
    snowfall: hourly.snowfall[index] ?? null,
    gusts: hourly.wind_gusts_10m[index] ?? null,
    visibility: hourly.visibility[index] ?? null,
  };
}

/** Her nokta icin, o noktaya varis saatindeki tahmin. Tahmin araligi disinda null. */
export async function fetchWeather(points: (LatLon & { eta: Date })[]): Promise<(Weather | null)[]> {
  const first = points[0].eta.getTime();
  const last = points[points.length - 1].eta.getTime();
  const hourly = await fetchHourly(points, first, last);
  return points.map((point, i) => (hourly ? weatherAt(hourly[i], point.eta) : null));
}

/**
 * Noktalarin `from`–`to` arasini kapsayan saatlik tahminleri. Farkli kalkis saatlerini yeniden
 * istek atmadan denemek icin genis bir aralik istenebilir. Aralik tamamen tahmin disindaysa null.
 */
export async function fetchHourly(points: LatLon[], from: number, to: number): Promise<Hourly[] | null> {
  const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const limit = Date.now() + 15 * DAY_MS;
  const first = Math.max(from, Date.now() - DAY_MS);
  const last = to + 3_600_000;
  if (first > limit) return null;

  const query = [
    `latitude=${points.map((p) => p.latitude.toFixed(4)).join(',')}`,
    `longitude=${points.map((p) => p.longitude.toFixed(4)).join(',')}`,
    `hourly=${FIELDS.join(',')}`,
    'timeformat=unixtime&timezone=GMT',
    `start_date=${day(first)}&end_date=${day(Math.min(last, limit))}`,
  ].join('&');
  const response = await request(`https://api.open-meteo.com/v1/forecast?${query}`);
  if (!response.ok) throw new UserError('weatherService');
  const body = (await response.json()) as { hourly: Hourly } | { hourly: Hourly }[];
  const locations = Array.isArray(body) ? body : [body];
  return locations.map((location) => location.hourly);
}

/** Tahmin hic yok ya da yagis, kar ya da hamle degeri eksik. */
export function isIncomplete(weather: Weather | null): boolean {
  return !weather || weather.precipitation === null || weather.snowfall === null || weather.gusts === null;
}

/**
 * Surus acisindan onem derecesi (WMO kodlari ve esik degerler). Once bilinen degerlere bakilir;
 * onlar sorun gostermiyor ama veri eksikse "good" denmez, "unknown" doner.
 */
export function severityOf(weather: Weather | null): Severity {
  if (!weather) return 'unknown';
  const { code, visibility, temperature } = weather;
  // Eksik deger hicbir esigi gecmez; eksiklik asagida ayrica degerlendirilir.
  const gusts = weather.gusts ?? 0;
  const snowfall = weather.snowfall ?? 0;
  const precipitation = weather.precipitation ?? 0;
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
  return isIncomplete(weather) ? 'unknown' : 'good';
}

export function describe(weather: Weather | null): { icon: string; text: WeatherKey } {
  if (!weather) return { icon: '❔', text: 'none' };
  const { code, isDay } = weather;
  if (code === 0) return { icon: isDay ? '☀️' : '🌙', text: 'clear' };
  if (code === 1) return { icon: isDay ? '🌤️' : '🌙', text: 'mostlyClear' };
  if (code === 2) return { icon: isDay ? '⛅' : '☁️', text: 'partlyCloudy' };
  if (code === 3) return { icon: '☁️', text: 'overcast' };
  if (code <= 48) return { icon: '🌫️', text: 'fog' };
  if ([56, 57, 66, 67].includes(code)) return { icon: '🧊', text: 'freezingRain' };
  if (code <= 55) return { icon: '🌦️', text: 'drizzle' };
  if (code <= 65) return { icon: '🌧️', text: code === 65 ? 'heavyRain' : 'rain' };
  if (code <= 77) return { icon: '🌨️', text: code === 75 ? 'heavySnow' : 'snow' };
  if (code <= 82) return { icon: '🌧️', text: code === 82 ? 'violentShowers' : 'showers' };
  if (code <= 86) return { icon: '🌨️', text: 'snowShowers' };
  return { icon: '⛈️', text: 'thunderstorm' };
}

const NIGHT_ICONS = ['clear', 'mostlyClear', 'partlyCloudy'] as const;
type NightIcon = (typeof NIGHT_ICONS)[number];

export type WeatherIconName = WeatherKey | `${NightIcon}Night`;

/** Ekrandaki cizim simgenin adi. `describe`dan turetilir ki simge ile yazi birbirinden ayrilmasin. */
export function weatherIcon(weather: Weather | null): WeatherIconName {
  const { text } = describe(weather);
  const night = weather?.isDay === false && NIGHT_ICONS.find((name) => name === text);
  return night ? `${night}Night` : text;
}
