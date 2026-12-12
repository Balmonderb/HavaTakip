import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { useEffect, useRef } from 'react';

import type { RouteMapProps } from '@/components/route-map.types';
import { SeverityColors } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { visibleMarkers } from '@/lib/markers';
import { describe } from '@/lib/weather';

/** react-native-maps web'i desteklemez; tarayicida Leaflet + OpenStreetMap kullanilir. */
export function RouteMap({ points, selected, onSelect }: RouteMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const { t } = useLanguage();

  useEffect(() => {
    if (!container.current) return;
    const instance = L.map(container.current, { zoomSnap: 0.25 });
    map.current = instance;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(instance);

    for (const point of points) {
      L.polyline(
        point.path.map((p): L.LatLngTuple => [p.latitude, p.longitude]),
        { color: SeverityColors[point.severity], weight: 5 }
      ).addTo(instance);
    }
    instance.fitBounds(
      L.latLngBounds(points.flatMap((p) => p.path.map((c): L.LatLngTuple => [c.latitude, c.longitude]))),
      { padding: [40, 40] }
    );
    return () => {
      instance.remove();
      map.current = null;
    };
  }, [points]);

  useEffect(() => {
    if (selected !== null) map.current?.panTo([points[selected].latitude, points[selected].longitude]);
  }, [points, selected]);

  useEffect(() => {
    if (!map.current) return;
    const layer = L.layerGroup().addTo(map.current);
    const severities = points.map((point) => point.severity);
    for (const i of visibleMarkers(severities, selected)) {
      const point = points[i];
      const { icon, text } = describe(point.weather);
      const temperature = point.weather ? ` ${Math.round(point.weather.temperature)}°` : '';
      const border = `${i === selected ? 4 : 2}px solid ${SeverityColors[point.severity]}`;
      L.marker([point.latitude, point.longitude], {
        title: t.weather[text],
        zIndexOffset: i === selected ? 1000 : 0,
        icon: L.divIcon({
          className: '',
          iconSize: [58, 28],
          html: `<div style="box-sizing:border-box;height:28px;display:flex;align-items:center;justify-content:center;white-space:pre;background:#fff;color:#000;border:${border};border-radius:14px;font:600 13px system-ui">${icon}${temperature}</div>`,
        }),
      })
        .on('click', () => onSelect(i))
        .addTo(layer);
    }
    return () => {
      layer.remove();
    };
  }, [points, selected, onSelect, t]);

  return <div ref={container} style={{ flex: 1, zIndex: 0 }} />;
}
