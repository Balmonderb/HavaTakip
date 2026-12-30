import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { WeatherIcon } from '@/components/weather-icon';
import { useTheme } from '@/hooks/use-theme';
import { mapSign } from '@/lib/markers';
import type { TripPoint } from '@/lib/trip';
import { weatherIcon } from '@/lib/weather';

type Props = {
  point: TripPoint;
  selected: boolean;
  /** Icindeki her resim yuklenince cagrilir. */
  onImageLoad?: () => void;
};

/** Haritadaki etiket: hava simgesi, sicaklik ve uyari isareti. Telefonda ve web'de aynidir. */
export function MapLabel({ point, selected, onImageLoad }: Props) {
  const theme = useTheme();
  const sign = mapSign(point);
  return (
    <View
      style={[
        styles.label,
        { borderColor: theme[point.severity], backgroundColor: theme.backgroundElement },
        selected && styles.selected,
      ]}>
      <WeatherIcon name={weatherIcon(point.weather)} size={22} onLoad={onImageLoad} />
      {point.weather && (
        <ThemedText type="smallBold">
          {Math.round(point.weather.temperature)}°{sign === '?' && '\u00A0?'}
        </ThemedText>
      )}
      {(sign === 'warn' || sign === 'stop') && (
        <Icon name={sign} color={point.severity} size={14} onLoad={onImageLoad} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 2,
    borderRadius: 16,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  // Kalinlasan kenarlik yerini ic bosluktan alir; iOS'ta buyuyen isaretci kuculmez (bkz. D-012).
  selected: { borderWidth: 4, paddingHorizontal: 5, paddingVertical: 1 },
});
