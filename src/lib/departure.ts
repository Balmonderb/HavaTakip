/** `minutes` gun icindeki dakikadir; null "simdi" demektir (yalnizca bugun). */
export type Departure = { day: number; minutes: number | null };

/** Secilen zaman kalkis mi, yoksa en gec varis mi. */
export type Timing = 'depart' | 'arrive';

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

/**
 * Gun degisince saati korur; o gun gecersizse uygun olana cevirir. Varis icin "simdi"
 * anlamsizdir: bugunun ilk uygun saati, o da kalmadiysa yarin secilir.
 */
export function changeDay(current: Departure, day: number, now = new Date(), timing: Timing = 'depart'): Departure {
  if (day > 0) return { day, minutes: current.minutes ?? DEFAULT_MINUTES };
  const slots = timeSlots(0, now);
  if (current.minutes !== null && slots.includes(current.minutes)) return { day, minutes: current.minutes };
  if (timing === 'depart') return { day, minutes: null };
  return slots.length > 0 ? { day, minutes: slots[0] } : { day: 1, minutes: DEFAULT_MINUTES };
}

/** Formdaki yolculuk zamani: hemen, belirli bir kalkis ya da en gec varis. */
export type TripTime = { timing: 'now' } | { timing: Timing; date: Date };

/** Istege donusturur; secilen zaman bu arada gecmisse kalkis simdi olur, varis oldugu gibi kalir. */
export function tripTimeRequest(time: TripTime, now = new Date()): { departure: number; arrival?: number } {
  if (time.timing === 'now') return { departure: now.getTime() };
  if (time.timing === 'arrive') return { departure: time.date.getTime(), arrival: time.date.getTime() };
  return { departure: Math.max(time.date.getTime(), now.getTime()) };
}

/** Saat secicinin acilistaki degeri: bir sonraki ceyrek saat. */
export function nextQuarter(now = new Date()): Date {
  const quarter = 15 * 60_000;
  return new Date(Math.ceil((now.getTime() + 60_000) / quarter) * quarter);
}
