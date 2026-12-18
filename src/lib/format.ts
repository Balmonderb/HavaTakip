import type { Strings } from './strings.ts';

const pad = (value: number) => String(value).padStart(2, '0');

export const formatTime = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export const formatDay = (date: Date, { locale }: Strings) =>
  locale.date(locale.days[date.getDay()], date.getDate(), locale.months[date.getMonth()]);

export const formatKm = (meters: number) => `${Math.round(meters / 1000)} km`;

export const formatDecimal = (value: number, { locale }: Strings) =>
  value.toFixed(1).replace('.', locale.decimal);

export function formatDuration(seconds: number, { locale }: Strings): string {
  const minutes = Math.round(seconds / 60);
  return locale.duration(Math.floor(minutes / 60), minutes % 60);
}
