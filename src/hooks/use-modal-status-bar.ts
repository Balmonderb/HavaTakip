import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';

/**
 * Modal'in onShow'u icin. Android 12-14'te yeni pencere durum cubugu simgelerinin rengini ana
 * pencereden yanlis aliyor ve acik temada simgeler beyaz kaliyor; pencere acilinca renk yeniden verilir.
 * Acikken tema degisirse _layout.tsx'teki StatusBar acik pencereleri de gunceller.
 */
export function useModalStatusBar() {
  const dark = useColorScheme() === 'dark';
  if (Platform.OS !== 'android') return undefined;
  return () => StatusBar.setStyle(dark ? 'light' : 'dark');
}
