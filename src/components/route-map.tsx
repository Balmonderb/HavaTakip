import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { type MapMarker, Marker, Polyline } from 'react-native-maps';

import { MapLabel } from '@/components/map-label';
import type { RouteMapProps } from '@/components/route-map.types';
import { ThemedText } from '@/components/themed-text';
import { SheetOverlap, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useLanguage } from '@/hooks/use-language';
import { useTextSizeKey } from '@/hooks/use-text-size';
import { useTheme } from '@/hooks/use-theme';
import { markerLayer, visibleMarkers } from '@/lib/markers';
import type { TripPoint } from '@/lib/trip';
import { spokenWeather } from '@/lib/trip-text';

const EDGE_PADDING = { top: 60, right: 50, bottom: 40, left: 50 };
// Alttaki liste haritanin ustune biner; saglayicinin yazisi (zorunlu) ortunun ustunde kalsin.
const MAP_PADDING = { top: 0, right: 0, bottom: SheetOverlap, left: 0 };

// Android'de Google Haritalar anahtarsiz derlemede uygulamayi cokertir (Expo Go haric).
const mapAvailable =
  Platform.OS !== 'android' ||
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
  Constants.expoConfig?.extra?.hasAndroidMapsKey === true;

/** iOS'ta Apple Haritalar, Android'de Google Haritalar. */
export function RouteMap({ points, selected, onSelect }: RouteMapProps) {
  const map = useRef<MapView>(null);
  const theme = useTheme();
  const scheme = useColorScheme();
  const { t } = useLanguage();
  const textSizeKey = useTextSizeKey();

  useEffect(() => {
    if (selected === null) return;
    const { latitude, longitude } = points[selected];
    map.current?.animateCamera({ center: { latitude, longitude } });
  }, [points, selected]);

  if (!mapAvailable) {
    return (
      <View style={styles.missing}>
        <ThemedText type="small">{t.result.mapMissing}</ThemedText>
      </View>
    );
  }

  const markers = visibleMarkers(
    points.map((point) => point.severity),
    selected
  );

  return (
    <MapView
      ref={map}
      style={styles.map}
      mapPadding={MAP_PADDING}
      onMapReady={() =>
        map.current?.fitToCoordinates(
          points.flatMap((point) => point.path),
          { edgePadding: EDGE_PADDING, animated: false }
        )
      }>
      {points.map((point, i) => (
        <Polyline
          key={`path-${i}`}
          coordinates={point.path}
          strokeColor={theme[point.severity]}
          strokeWidth={5}
        />
      ))}
      {markers.map((i) => (
        <PointMarker
          // iOS'ta isaretci buyur ama kuculmez, etiket noktasindan kayar; yazi boyutu degisince yeniden
          // kurulur. Android'de isaretci bir resimdir; tema degisince yeni simgelerle yeniden kurulur.
          key={`marker-${i}-${Platform.OS === 'ios' ? textSizeKey : scheme}`}
          index={i}
          point={points[i]}
          selected={i === selected}
          onSelect={onSelect}
        />
      ))}
    </MapView>
  );
}

type PointMarkerProps = {
  index: number;
  point: TripPoint;
  selected: boolean;
  onSelect: RouteMapProps['onSelect'];
};

function PointMarker({ index, point, selected, onSelect }: PointMarkerProps) {
  const marker = useRef<MapMarker>(null);
  const { t } = useLanguage();
  // Android etiketin resmini kendiliginden yenilemez: simge yuklenince ya da etiket, boyutu ayni
  // kalarak degisince (secim) yeniden cizdirilir. iOS'ta bu komut bir sey yapmaz.
  const redraw = () => marker.current?.redraw();
  useEffect(() => {
    marker.current?.redraw();
  });

  return (
    <Marker
      ref={marker}
      accessibilityLabel={spokenWeather(point, t)}
      coordinate={{ latitude: point.latitude, longitude: point.longitude }}
      anchor={{ x: 0.5, y: 0.5 }}
      onPress={() => onSelect(index)}
      zIndex={markerLayer(point.severity, selected)}>
      <MapLabel point={point} selected={selected} onImageLoad={redraw} />
    </Marker>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
});
