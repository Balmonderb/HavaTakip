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

/** Plan bolumundeki secim: cikis saati mi, varmak istenen saat mi. */
export type Plan = { mode: Timing; date: Date };

/** − / + dugmelerinin adimi (dakika). */
export const STEP_MINUTES = 15;

const MINUTE = 60_000;

/**
 * Varmak istenen saate gore cikis: varis - rota suresi, dakikaya asagi yuvarlanir ki gosterilen
 * saat varisi kacirtmasin. Gec kalma yuvarlanmamis cikisla olculur: birkac saniye payi varken
 * "gec" denmez. Cikis gecmisteyse simdi cikilir ve `late` true olur.
 */
export function departureForArrival(arrival: number, durationSeconds: number, now = Date.now()) {
  const exact = arrival - durationSeconds * 1000;
  if (exact < now) return { departure: now, late: true };
  return { departure: Math.floor(exact / MINUTE) * MINUTE, late: false };
}

/** Cikis saatine gore tahmini varis; dakikaya yukari yuvarlanir. */
export function estimatedArrival(departure: number, durationSeconds: number): number {
  return Math.ceil((departure + durationSeconds * 1000) / MINUTE) * MINUTE;
}

const STEP_MS = STEP_MINUTES * MINUTE;

/**
 * Plan bolumunde secilebilecek en erken ve en gec saat. Ikisi de ceyrek saat izgarasindadir ki
 * − / + sinira gelince izgaradan cikmasin. Ust sinir takvimle sayilir: saat degisiminde kaymaz.
 */
export function planLimits(forecastDays: number, now = new Date()): { min: Date; max: Date } {
  const last = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + forecastDays - 1,
    now.getHours(),
    now.getMinutes()
  );
  return { min: nextQuarter(now), max: new Date(Math.floor(last.getTime() / STEP_MS) * STEP_MS) };
}

const clamp = (date: Date, min: Date, max: Date) => (date < min ? min : date > max ? max : date);

/** − / + : saati ceyrek saatlik izgaraya oturtup `steps` adim kaydirir, [min, max] icinde tutar. */
export function stepTime(date: Date, steps: number, min: Date, max: Date): Date {
  const snapped = steps < 0 ? Math.ceil(date.getTime() / STEP_MS) : Math.floor(date.getTime() / STEP_MS);
  return clamp(new Date((snapped + steps) * STEP_MS), min, max);
}

/** Bugunden `day` gun sonrasina tasir, saat ve dakika korunur; [min, max] icinde tutar. */
export function onDay(date: Date, day: number, min: Date, max: Date, now = new Date()): Date {
  const moved = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, date.getHours(), date.getMinutes());
  return clamp(moved, min, max);
}

/** Tarihin bugunden kac gun sonra oldugu (0 bugun). */
export function dayIndex(date: Date, now = new Date()): number {
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((start(date) - start(now)) / 86_400_000);
}
