import { formatDay, formatTime } from './format.ts';
import type { Strings } from './strings.ts';
import type { TripPoint } from './trip.ts';
import { describe, type Severity } from './weather.ts';

/** Widget ayri bir ortamda calisir; gereken her sey hazir metin olarak gonderilir. */
export type TripWidgetProps = {
  title: string;
  subtitle: string;
  status: string;
  severity: Severity;
  rows: { time: string; icon: string; temperature: string; severity: Severity }[];
  updated: string;
};

const MAX_ROWS = 5;
const CLEAR_AFTER_MS = 60 * 60 * 1000;

/** Hic yolculuk planlanmadiginda ve yolculuk bittikten sonra gosterilir. */
export const EMPTY_WIDGET: TripWidgetProps = {
  title: 'HavaTakip',
  subtitle: 'Bir yolculuk planlayın\nPlan a trip',
  status: '',
  severity: 'unknown',
  rows: [],
  updated: '',
};

function status(points: TripPoint[], t: Strings): { status: string; severity: Severity } {
  const count = (severity: Severity) => points.filter((p) => p.severity === severity).length;
  if (count('danger') > 0) return { status: t.widget.danger(count('danger')), severity: 'danger' };
  if (count('caution') > 0) return { status: t.widget.caution(count('caution')), severity: 'caution' };
  if (count('unknown') > 0) return { status: t.widget.missing, severity: 'unknown' };
  return { status: t.widget.allGood, severity: 'good' };
}

/**
 * Widget'in zaman cizelgesi: yolculuk ilerledikce gecilen noktalar duser, varistan bir saat
 * sonra widget bosalir. Ilk kayit her zaman "simdi"dir.
 */
export function widgetTimeline(
  points: TripPoint[],
  title: string,
  t: Strings,
  now = new Date()
): { date: Date; props: TripWidgetProps }[] {
  const start = points[0].eta;
  const propsFrom = (index: number): TripWidgetProps => {
    const remaining = points.slice(index);
    return {
      title,
      subtitle: `${formatDay(start, t)} ${formatTime(start)}`,
      ...status(remaining, t),
      rows: remaining.slice(0, MAX_ROWS).map((point) => ({
        time: formatTime(point.eta),
        icon: describe(point.weather).icon,
        temperature: point.weather ? `${Math.round(point.weather.temperature)}°` : '–',
        severity: point.severity,
      })),
      // Widget tahmini kendisi yenilemez; ne zaman alindigi gun olarak da gorunmeli.
      updated: t.widget.updated(`${formatDay(now, t)} ${formatTime(now)}`),
    };
  };

  const passed = points.filter((point) => point.eta <= now).length;
  return [
    { date: now, props: propsFrom(Math.max(0, passed - 1)) },
    ...points.flatMap((point, i) =>
      i > 0 && point.eta > now ? [{ date: point.eta, props: propsFrom(i) }] : []
    ),
    { date: new Date(points[points.length - 1].eta.getTime() + CLEAR_AFTER_MS), props: EMPTY_WIDGET },
  ];
}
