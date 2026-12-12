import type { TripPoint } from '@/lib/trip';

export type RouteMapProps = {
  points: TripPoint[];
  selected: number | null;
  onSelect: (index: number) => void;
};
