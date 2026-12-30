import '@/global.css';

import { Platform } from 'react-native';

import { Colors } from '@/lib/colors';

export { Colors, SplashColors, type ThemeColor } from '@/lib/colors';

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const MaxContentWidth = 800;

/** Ana ekranin altinda yuzen balonlarin (oneri, geri bildirim) yuksekligi. */
export const FloatingButtonSize = 56;

/** Sonuc ekraninda listenin haritanin ustune binen yuksekligi. */
export const SheetOverlap = 22;

/** Kartlarin ve yuzen dugmelerin ortak golgesi. */
export const Shadow = {
  card: {
    shadowColor: '#33204F',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  floating: {
    shadowColor: '#140822',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
} as const;

/** Gecici: harita ve liste `theme[severity]` kullanmaya baslayinca kaldirilacak. */
export const SeverityColors = {
  good: Colors.light.good,
  caution: Colors.light.caution,
  danger: Colors.light.danger,
  unknown: Colors.light.unknown,
} as const;
