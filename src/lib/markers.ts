import type { TripPoint } from './trip.ts';
import type { Severity } from './weather.ts';

const RANK: Record<Severity, number> = { good: 0, unknown: 1, caution: 2, danger: 3 };
const MIDDLE_MARKERS = 4;

/**
 * Haritada isaretci gosterilecek noktalar. Hepsi cizilirse rotayi kapatir; bu yuzden iki uc,
 * secili nokta ve aradaki her bolumun en kotu havasi secilir. Cizgi rengi tum noktalari yansitir.
 */
export function visibleMarkers(severities: Severity[], selected: number | null): number[] {
  const last = severities.length - 1;
  const shown = new Set([0, last]);
  if (selected !== null) shown.add(selected);

  const middle = last - 1;
  const groups = Math.min(MIDDLE_MARKERS, middle);
  for (let group = 0; group < groups; group++) {
    const from = 1 + Math.floor((group * middle) / groups);
    const to = 1 + Math.floor(((group + 1) * middle) / groups);
    let worst = Math.floor((from + to - 1) / 2);
    for (let i = from; i < to; i++) {
      if (RANK[severities[i]] > RANK[severities[worst]]) worst = i;
    }
    shown.add(worst);
  }
  return [...shown].sort((a, b) => a - b);
}

/** Harita etiketlerinin cizim sirasi (1-5): onemli hava digerlerini, secili etiket hepsini orter. */
export const markerLayer = (severity: Severity, selected: boolean): number => (selected ? 5 : RANK[severity] + 1);

/**
 * Harita etiketinde sicakligin yanindaki isaret. Tahmin hic yoksa hava simgesi zaten soru isaretidir;
 * eksik tahminde "?" yazilir ki etiket yalnizca renkle ayrilmasin.
 */
export function mapSign({ severity, weather }: TripPoint): 'warn' | 'stop' | '?' | null {
  if (severity === 'danger') return 'stop';
  if (severity === 'caution') return 'warn';
  return severity === 'unknown' && weather ? '?' : null;
}
