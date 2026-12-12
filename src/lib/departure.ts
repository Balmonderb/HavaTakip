/** `minutes` gun icindeki dakikadir; null "simdi" demektir (yalnizca bugun). */
export type Departure = { day: number; minutes: number | null };

const SLOT_MINUTES = 30;
const DEFAULT_MINUTES = 8 * 60;

/** Bugunden `day` gun sonrasinin yerel saati. */
export function toDate({ day, minutes }: Departure, now = new Date()): Date {
  if (minutes === null) return now;
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, 0, minutes);
  return date < now ? now : date;
}

export function timeSlots(day: number, now = new Date()): number[] {
  const passed = day === 0 ? now.getHours() * 60 + now.getMinutes() : -1;
  return Array.from({ length: (24 * 60) / SLOT_MINUTES }, (_, i) => i * SLOT_MINUTES).filter(
    (minutes) => minutes > passed
  );
}

/** Gun degisince saati korur; o gun gecersizse uygun olana cevirir. */
export function changeDay(current: Departure, day: number, now = new Date()): Departure {
  if (day > 0) return { day, minutes: current.minutes ?? DEFAULT_MINUTES };
  const valid = current.minutes !== null && timeSlots(0, now).includes(current.minutes);
  return { day, minutes: valid ? current.minutes : null };
}
