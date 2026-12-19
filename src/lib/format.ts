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

/** "Bugün 19:55", "Yarın 08:00" ya da "Per 17 Ara 08:00". */
export function whenLabel(date: Date, t: Strings, now = new Date()): string {
  const days = Math.round(
    (new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() -
      new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) /
      86_400_000
  );
  const day = days === 0 ? t.form.today : days === 1 ? t.form.tomorrow : formatDay(date, t);
  return `${day} ${formatTime(date)}`;
}
