import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { MapLabel } from '@/components/map-label';
import type { RouteMapProps } from '@/components/route-map.types';
import { SheetOverlap } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';
import { markerLayer, visibleMarkers } from '@/lib/markers';
import type { TripPoint } from '@/lib/trip';
import { spokenWeather } from '@/lib/trip-text';

/** Leaflet etiketin dikey konumunu da siraya ekler; katmanlar arasi fark ondan buyuk olmali. */
const LAYER_STEP = 10_000;

/** react-native-maps web'i desteklemez; tarayicida Leaflet + OpenStreetMap kullanilir. */
export function RouteMap({ points, selected, onSelect }: RouteMapProps) {
  const [map, setMap] = useState<L.Map | null>(null);
  const theme = useTheme();

  const attach = useCallback((container: HTMLDivElement) => {
    const instance = L.map(container, { zoomSnap: 0.25 });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(instance);
    // Alttaki liste haritanin ustune biner; kaynak yazisi (zorunlu) ortunun ustunde kalsin.
    const attribution = instance.attributionControl.getContainer();
    if (attribution) attribution.style.marginBottom = `${SheetOverlap}px`;
    setMap(instance);
    return () => {
      instance.remove();
      setMap(null);
    };
  }, []);

  useEffect(() => {
    map?.fitBounds(
      L.latLngBounds(points.flatMap((p) => p.path.map((c): L.LatLngTuple => [c.latitude, c.longitude]))),
      { padding: [40, 40] }
    );
  }, [map, points]);

  // Ayri bir effect: tema degisince cizgiler yeniden boyanir ama harita kaydirildigi yerde kalir.
  useEffect(() => {
    if (!map) return;
    const lines = L.layerGroup().addTo(map);
    for (const point of points) {
      L.polyline(
        point.path.map((p): L.LatLngTuple => [p.latitude, p.longitude]),
        { color: theme[point.severity], weight: 5 }
      ).addTo(lines);
    }
    return () => {
      lines.remove();
    };
  }, [map, points, theme]);

  useEffect(() => {
    if (selected !== null) map?.panTo([points[selected].latitude, points[selected].longitude]);
  }, [map, points, selected]);

  const markers = visibleMarkers(
    points.map((point) => point.severity),
    selected
  );

  return (
    <>
      <div ref={attach} style={{ flex: 1, zIndex: 0 }} />
      {map &&
        markers.map((i) => (
          <PointMarker key={i} map={map} index={i} point={points[i]} selected={i === selected} onSelect={onSelect} />
        ))}
    </>
  );
}

type PointMarkerProps = {
  map: L.Map;
  index: number;
  point: TripPoint;
  selected: boolean;
  onSelect: RouteMapProps['onSelect'];
};

/** Leaflet'e bos bir oge verir, etiketi React bu ogenin icine cizer. */
function PointMarker({ map, index, point, selected, onSelect }: PointMarkerProps) {
  const { t } = useLanguage();
  const [content] = useState(() => document.createElement('div'));
  const { latitude, longitude, severity } = point;
  const title = spokenWeather(point, t);

  useEffect(() => {
    const marker = L.marker([latitude, longitude], {
      title,
      zIndexOffset: markerLayer(severity, selected) * LAYER_STEP,
      icon: L.divIcon({ className: '', iconSize: undefined, html: content }),
    });
    marker.on('click', () => onSelect(index));
    // Etiketin genisligi icerige gore degisir; ortasi noktanin ustune gelsin. Harita ilk konumunu
    // almadan oge olusmaz, bu yuzden eklenmesi beklenir.
    marker.on('add', () => {
      const element = marker.getElement();
      if (element) Object.assign(element.style, { width: 'max-content', translate: '-50% -50%' });
    });
    marker.addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, content, latitude, longitude, severity, title, selected, index, onSelect]);

  return createPortal(<MapLabel point={point} selected={selected} />, content);
}
