import { formatDay, formatDecimal, formatDuration, formatKm, formatTime } from './format.ts';
import type { Strings } from './strings.ts';
import type { Trip, TripPoint, TripRequest } from './trip.ts';
import { describe, isIncomplete, type Severity } from './weather.ts';

export const tripTitle = ({ origin, destination }: TripRequest) =>
  `${origin.name.split(',')[0]} → ${destination.name.split(',')[0]}`;

/** Kalkis ve varis saati, mesafe ve sure; varis baska gune dusuyorsa gunu de yazilir. */
export function tripTimes(trip: Trip, t: Strings): string {
  const start = trip.points[0].eta;
  const end = trip.points[trip.points.length - 1].eta;
  const endDay = formatDay(end, t) !== formatDay(start, t) ? `${formatDay(end, t)} ` : '';
  return (
    `${formatDay(start, t)} ${formatTime(start)} – ${endDay}${formatTime(end)} · ` +
    `${formatKm(trip.distance)} · ${formatDuration(trip.duration, t)}`
  );
}

/** Sonuc ekranindaki kalkis satiri ve kutular; varis baska gune dusuyorsa gun adi da yazilir. */
export function tripStats(
  trip: Trip,
  t: Strings
): { departs: string; duration: string; distance: string; arrival: string } {
  const start = trip.points[0].eta;
  const end = trip.points[trip.points.length - 1].eta;
  const endDay = formatDay(end, t) !== formatDay(start, t) ? `${t.locale.days[end.getDay()]} ` : '';
  return {
    departs: t.result.departs(`${formatDay(start, t)} ${formatTime(start)}`),
    duration: formatDuration(trip.duration, t),
    distance: formatKm(trip.distance),
    arrival: `${endDay}${formatTime(end)}`,
  };
}

/** Varisa gore planlandiysa: en gec cikis, ya da yetisilemiyorsa tahmini varis. */
export function arrivalNote(trip: Trip, t: Strings): string | null {
  if (!trip.arriveBy) return null;
  const when = (date: Date) => `${formatDay(date, t)} ${formatTime(date)}`;
  const target = when(trip.arriveBy);
  return trip.late
    ? t.result.tooLate(target, when(trip.points[trip.points.length - 1].eta))
    : t.result.leaveBy(target, when(trip.points[0].eta));
}

export function summarize(points: TripPoint[], { result: t }: Strings): string {
  const count = (severity: Severity) => points.filter((point) => point.severity === severity).length;
  // Bilinmeyen noktalar ikiye ayrilir: tahmini hic olmayan ve tahmini eksik olan.
  const unknown = points.filter((point) => point.severity === 'unknown');
  const partial = unknown.filter((point) => point.weather).length;
  const missing = unknown.length - partial;
  const parts = [
    count('danger') > 0 && t.danger(count('danger')),
    count('caution') > 0 && t.caution(count('caution')),
    partial > 0 && t.partial(partial),
    missing > 0 && t.missing(missing),
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : t.allGood;
}

export function details({ weather }: TripPoint, t: Strings): string {
  if (!weather) return t.result.outOfRange;
  const { precipitation, precipitationProbability, snowfall, gusts, visibility } = weather;
  return [
    isIncomplete(weather) && t.result.partialData,
    precipitation !== null && precipitation > 0 && t.result.precipitation(formatDecimal(precipitation, t)),
    precipitationProbability !== null && t.result.probability(precipitationProbability),
    snowfall !== null && snowfall > 0 && t.result.snowfall(formatDecimal(snowfall, t)),
    gusts !== null && t.result.gusts(Math.round(gusts)),
    visibility !== null && visibility < 5000 && t.result.visibility(formatDecimal(visibility / 1000, t)),
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Onem derecesi, sicaklik ve hava. Bilinmeyende derece yerine "Tahmin yok" ya da "veri eksik" soylenir. */
const spokenParts = ({ severity, weather }: TripPoint, t: Strings): string[] => [
  ...(severity === 'unknown' ? [] : [t.result.severity[severity]]),
  ...(weather ? [`${Math.round(weather.temperature)}°`] : []),
  t.weather[describe(weather).text],
];

/** Harita etiketinin ekran okuyucu metni. */
export const spokenWeather = (point: TripPoint, t: Strings): string =>
  [...spokenParts(point, t), ...(point.weather && isIncomplete(point.weather) ? [t.result.partialData] : [])].join(', ');

/** Liste satirinin ekran okuyucu metni; "veri eksik" ayrintilarla gelir. */
export const spokenPoint = (point: TripPoint, t: Strings): string =>
  [
    formatTime(point.eta),
    formatKm(point.distance),
    ...spokenParts(point, t),
    details(point, t).replaceAll(' · ', ', '),
  ].join(', ');

/** Mesajlasma uygulamalarinda renk olmadigi icin onem derecesi isaretle gosterilir. */
const MARK: Record<Severity, string> = { good: '🟢', caution: '🟠', danger: '🔴', unknown: '⚪' };

/** WhatsApp gibi uygulamalara gonderilen duz metin ozet. */
export function shareMessage(request: TripRequest, trip: Trip, t: Strings): string {
  const rows = trip.points.map((point) => {
    const { icon, text } = describe(point.weather);
    const temperature = point.weather ? `${Math.round(point.weather.temperature)}° ` : '';
    const row = `${MARK[point.severity]} ${formatTime(point.eta)} · ${formatKm(point.distance)} · ${icon} ${temperature}${t.weather[text]}`;
    // Sorunsuz noktalarin ayrintisi mesaji uzatir; yalnizca dikkat gerekenler yazilir.
    return point.severity === 'good' ? row : `${row}\n    ${details(point, t)}`;
  });
  return [
    tripTitle(request),
    tripTimes(trip, t),
    ...[arrivalNote(trip, t)].filter((line) => line !== null),
    summarize(trip.points, t),
    '',
    ...rows,
    '',
    `${t.result.weatherSource}: Open-Meteo.com · HavaTakip`,
  ].join('\n');
}
