/** Secilen zaman kalkis mi, yoksa en gec varis mi. */
export type Timing = 'depart' | 'arrive';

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
