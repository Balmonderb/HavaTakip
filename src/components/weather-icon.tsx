import { Image, type ImageSourcePropType } from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';
import type { WeatherIconName } from '@/lib/weather';

// Metro dosya adini derlerken gormeli; bu yuzden her dosya tek tek yazilir.
const SOURCES: Record<'light' | 'dark', Record<WeatherIconName, ImageSourcePropType>> = {
  light: {
    clear: require('@/assets/images/weather/clear.png'),
    clearNight: require('@/assets/images/weather/clear-night.png'),
    mostlyClear: require('@/assets/images/weather/mostly-clear.png'),
    mostlyClearNight: require('@/assets/images/weather/mostly-clear-night.png'),
    partlyCloudy: require('@/assets/images/weather/partly-cloudy.png'),
    partlyCloudyNight: require('@/assets/images/weather/partly-cloudy-night.png'),
    overcast: require('@/assets/images/weather/overcast.png'),
    fog: require('@/assets/images/weather/fog.png'),
    drizzle: require('@/assets/images/weather/drizzle.png'),
    rain: require('@/assets/images/weather/rain.png'),
    heavyRain: require('@/assets/images/weather/heavy-rain.png'),
    freezingRain: require('@/assets/images/weather/freezing-rain.png'),
    showers: require('@/assets/images/weather/showers.png'),
    violentShowers: require('@/assets/images/weather/violent-showers.png'),
    snow: require('@/assets/images/weather/snow.png'),
    heavySnow: require('@/assets/images/weather/heavy-snow.png'),
    snowShowers: require('@/assets/images/weather/snow-showers.png'),
    thunderstorm: require('@/assets/images/weather/thunderstorm.png'),
    none: require('@/assets/images/weather/none.png'),
  },
  dark: {
    clear: require('@/assets/images/weather/clear-dark.png'),
    clearNight: require('@/assets/images/weather/clear-night-dark.png'),
    mostlyClear: require('@/assets/images/weather/mostly-clear-dark.png'),
    mostlyClearNight: require('@/assets/images/weather/mostly-clear-night-dark.png'),
    partlyCloudy: require('@/assets/images/weather/partly-cloudy-dark.png'),
    partlyCloudyNight: require('@/assets/images/weather/partly-cloudy-night-dark.png'),
    overcast: require('@/assets/images/weather/overcast-dark.png'),
    fog: require('@/assets/images/weather/fog-dark.png'),
    drizzle: require('@/assets/images/weather/drizzle-dark.png'),
    rain: require('@/assets/images/weather/rain-dark.png'),
    heavyRain: require('@/assets/images/weather/heavy-rain-dark.png'),
    freezingRain: require('@/assets/images/weather/freezing-rain-dark.png'),
    showers: require('@/assets/images/weather/showers-dark.png'),
    violentShowers: require('@/assets/images/weather/violent-showers-dark.png'),
    snow: require('@/assets/images/weather/snow-dark.png'),
    heavySnow: require('@/assets/images/weather/heavy-snow-dark.png'),
    snowShowers: require('@/assets/images/weather/snow-showers-dark.png'),
    thunderstorm: require('@/assets/images/weather/thunderstorm-dark.png'),
    none: require('@/assets/images/weather/none-dark.png'),
  },
};

type Props = { name: WeatherIconName; size?: number; onLoad?: () => void };

/** Hava simgesi. Hava durumu her zaman yaziyla da verilir; simge ekran okuyucuya okunmaz. */
export function WeatherIcon({ name, size = 36, onLoad }: Props) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return (
    <Image
      accessible={false}
      source={SOURCES[scheme][name]}
      fadeDuration={0}
      onLoad={onLoad}
      style={{ width: size, height: size }}
    />
  );
}
