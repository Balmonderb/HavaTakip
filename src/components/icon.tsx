import { Image } from 'react-native';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Severity } from '@/lib/weather';

const SOURCES = {
  back: require('@/assets/images/ui/back.png'),
  chat: require('@/assets/images/ui/chat.png'),
  check: require('@/assets/images/ui/check.png'),
  clock: require('@/assets/images/ui/clock.png'),
  down: require('@/assets/images/ui/down.png'),
  lamp: require('@/assets/images/ui/lamp.png'),
  link: require('@/assets/images/ui/link.png'),
  map: require('@/assets/images/ui/map.png'),
  pin: require('@/assets/images/ui/pin.png'),
  share: require('@/assets/images/ui/share.png'),
  stop: require('@/assets/images/ui/stop.png'),
  warn: require('@/assets/images/ui/warn.png'),
  x: require('@/assets/images/ui/x.png'),
} as const;

export type IconName = keyof typeof SOURCES;

type Props = { name: IconName; color?: ThemeColor; size?: number; onLoad?: () => void };

/** Tek renkli simge. Anlamini yanindaki yazi ya da dugmenin etiketi verir; kendisi okunmaz. */
export function Icon({ name, color = 'text', size = 24, onLoad }: Props) {
  const theme = useTheme();
  return (
    <Image
      accessible={false}
      source={SOURCES[name]}
      tintColor={theme[color]}
      resizeMode="contain"
      fadeDuration={0}
      onLoad={onLoad}
      style={{ width: size, height: size }}
    />
  );
}

const SEVERITY_ICONS = { good: 'check', caution: 'warn', danger: 'stop', unknown: null } as const;

/** Onem derecesinin isareti. Bilinmeyende isaret yoktur: soru isaretli hava simgesi ya da "veri eksik" soyler. */
export function SeverityIcon({ severity, size }: { severity: Severity; size?: number }) {
  const name = SEVERITY_ICONS[severity];
  return name && <Icon name={name} color={severity} size={size} />;
}
