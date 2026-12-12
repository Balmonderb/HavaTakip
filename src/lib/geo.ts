export type LatLon = { latitude: number; longitude: number };

/** Rota servisinden gelen tek bir adim (manevra). */
export type RouteStep = { points: LatLon[]; distance: number; duration: number };

/** Rota uzerindeki bir nokta: baslangictan itibaren gecen sure (sn) ve mesafe (m). */
export type TimedPoint = LatLon & { time: number; distance: number };

const EARTH_RADIUS_M = 6371000;
const SAMPLE_INTERVAL_S = 30 * 60;
const MIN_SAMPLES = 3;
const MAX_SAMPLES = 25;

const rad = (degrees: number) => (degrees * Math.PI) / 180;

export function haversine(a: LatLon, b: LatLon): number {
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Adimlari tek bir zaman cizelgesine cevirir. Her adimin kendi hizi korunur;
 * sureler toplami `totalDuration` (trafik dahil) olacak sekilde olceklenir.
 */
export function buildTimeline(steps: RouteStep[], totalDuration: number): TimedPoint[] {
  const stepSum = steps.reduce((sum, step) => sum + step.duration, 0);
  const scale = stepSum > 0 ? totalDuration / stepSum : 1;
  const timeline: TimedPoint[] = [];
  let time = 0;
  let distance = 0;

  for (const step of steps) {
    const lengths = step.points.map((p, i) => (i === 0 ? 0 : haversine(step.points[i - 1], p)));
    const total = lengths.reduce((sum, length) => sum + length, 0);
    let covered = 0;
    step.points.forEach((point, i) => {
      covered += lengths[i];
      const ratio = total > 0 ? covered / total : 0;
      const last = timeline[timeline.length - 1];
      if (last && last.latitude === point.latitude && last.longitude === point.longitude) return;
      timeline.push({
        latitude: point.latitude,
        longitude: point.longitude,
        time: time + step.duration * scale * ratio,
        distance: distance + step.distance * ratio,
      });
    });
    time += step.duration * scale;
    distance += step.distance;
  }
  return timeline;
}

export function pointAt(timeline: TimedPoint[], time: number): TimedPoint {
  const next = timeline.findIndex((p) => p.time >= time);
  if (next === 0) return timeline[0];
  if (next === -1) return timeline[timeline.length - 1];
  const a = timeline[next - 1];
  const b = timeline[next];
  const ratio = b.time > a.time ? (time - a.time) / (b.time - a.time) : 0;
  const mix = (from: number, to: number) => from + (to - from) * ratio;
  return {
    latitude: mix(a.latitude, b.latitude),
    longitude: mix(a.longitude, b.longitude),
    distance: mix(a.distance, b.distance),
    time,
  };
}

/** Yaklasik her 30 dakikada bir, bas ve son dahil esit aralikli noktalar. */
export function sampleTimeline(timeline: TimedPoint[]): TimedPoint[] {
  const total = timeline[timeline.length - 1].time;
  const wanted = Math.round(total / SAMPLE_INTERVAL_S) + 1;
  const count = Math.min(MAX_SAMPLES, Math.max(MIN_SAMPLES, wanted));
  return Array.from({ length: count }, (_, i) => pointAt(timeline, (total * i) / (count - 1)));
}

/** Her ornek noktanin etrafindaki rota parcasi (komsu noktalarla orta noktaya kadar). */
export function splitAroundSamples(timeline: TimedPoint[], samples: TimedPoint[]): LatLon[][] {
  return samples.map((sample, i) => {
    const from = i === 0 ? sample.time : (samples[i - 1].time + sample.time) / 2;
    const to = i === samples.length - 1 ? sample.time : (sample.time + samples[i + 1].time) / 2;
    return [
      pointAt(timeline, from),
      ...timeline.filter((p) => p.time > from && p.time < to),
      pointAt(timeline, to),
    ].map(({ latitude, longitude }) => ({ latitude, longitude }));
  });
}
