import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';

import { TextSizeContext, useTextSizeProbe } from '@/hooks/use-text-size';

/**
 * Yazi boyutu ayari uygulama acikken degisince Android'de React Native, Stack icindeki yazilari eski
 * boyutta birakiyor; Stack disindakileri ise yeniden olcuyor. Buradaki gorunmez yazi Stack disinda
 * durur ve olcusu degisince ekranlardaki yazilar yeniden kurulur (bkz. themed-text, route-map).
 * iOS'ta da yazilar eski boyutta kaliyordu; ayni cozum simulatorde ise yaradi, nedeni arastirilmadi.
 * Icerigin altinda kalsin diye once cizilir: ustte olsaydi geri dugmesinin dokunuslarini alirdi.
 */
export function TextSizeProvider({ children }: { children: ReactNode }) {
  const { revision, onLayout } = useTextSizeProbe();
  if (Platform.OS === 'web') return children;
  return (
    <TextSizeContext value={revision}>
      <Text accessible={false} importantForAccessibility="no" onLayout={onLayout} style={styles.probe}>
        00000000
      </Text>
      {children}
    </TextSizeContext>
  );
}

const styles = StyleSheet.create({
  probe: { position: 'absolute', opacity: 0, fontSize: 14 },
});
