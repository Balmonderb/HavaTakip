import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import type { RouteMapProps } from '@/components/route-map.types';
import { ThemedText } from '@/components/themed-text';
import { SeverityColors, Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useTextSizeKey } from '@/hooks/use-text-size';
import { visibleMarkers } from '@/lib/markers';
import { describe } from '@/lib/weather';

const EDGE_PADDING = { top: 60, right: 50, bottom: 40, left: 50 };

// Android'de Google Haritalar anahtarsiz derlemede uygulamayi cokertir (Expo Go haric).
const mapAvailable =
  Platform.OS !== 'android' ||
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
  Constants.expoConfig?.extra?.hasAndroidMapsKey === true;

/** iOS'ta Apple Haritalar, Android'de Google Haritalar. */
export function RouteMap({ points, selected, onSelect }: RouteMapProps) {
  const map = useRef<MapView>(null);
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
          strokeColor={SeverityColors[point.severity]}
          strokeWidth={5}
        />
      ))}
      {markers.map((i) => {
        const point = points[i];
        const color = SeverityColors[point.severity];
        const { icon, text } = describe(point.weather);
        return (
          <Marker
            // iOS'ta isaretci buyur ama kuculmez, etiket noktasindan kayar; yazi boyutu degisince yeniden kurulur.
            key={Platform.OS === 'ios' ? `marker-${i}-${textSizeKey}` : `marker-${i}`}
            accessibilityLabel={t.weather[text]}
            coordinate={{ latitude: point.latitude, longitude: point.longitude }}
            anchor={{ x: 0.5, y: 0.5 }}
            onPress={() => onSelect(i)}
            zIndex={i === selected ? 2 : 1}>
            <View style={[styles.marker, { borderColor: color }, i === selected && styles.selected]}>
              {/* Yazi boyutu ayari degisince yeniden kurulur (bkz. text-size-provider). */}
              <Text key={textSizeKey} style={styles.label}>
                {icon}
                {point.weather && ` ${Math.round(point.weather.temperature)}°`}
              </Text>
            </View>
          </Marker>
        );
      })}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  marker: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderRadius: 14,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  selected: { borderWidth: 4 },
  label: { color: '#000', fontSize: 13, fontWeight: 600 },
});
