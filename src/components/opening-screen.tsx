import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Animated, Image, Platform, StyleSheet, Text } from 'react-native';

import { SplashColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

const VISIBLE_MS = 1200;
const FADE_MS = 350;

SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * Logolu acilis. Yerel acilis ekraniyla ayni renk ve konumu kullanir; Expo Go yerel ekrani
 * gostermedigi icin orada da logo bununla gorunur.
 */
export function OpeningScreen({ ready }: { ready: boolean }) {
  const backgroundColor = SplashColors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const [opacity] = useState(() => new Animated.Value(1));
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const fade = Animated.timing(opacity, {
      toValue: 0,
      delay: VISIBLE_MS,
      duration: FADE_MS,
      useNativeDriver: Platform.OS !== 'web',
    });
    fade.start(({ finished }) => finished && setDone(true));
    return () => fade.stop();
  }, [opacity, ready]);

  if (done) return null;
  return (
    <Animated.View
      onLayout={() => SplashScreen.hide()}
      style={[StyleSheet.absoluteFill, styles.screen, { backgroundColor, opacity }]}>
      {/* Zemin iki temada da koyu, simgeler hep acik renk; ekran kalkinca _layout'taki stil geri gelir. */}
      {Platform.OS === 'android' && <StatusBar style="light" />}
      <Image source={require('@/assets/images/splash-icon.png')} style={styles.logo} />
      <Text style={styles.name}>HavaTakip</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { alignItems: 'center', justifyContent: 'center' },
  // app.json'daki imageWidth ile ayni; daha buyugunun koselerini Android 12+ yuvarlak kirpar.
  logo: { width: 150, height: 150 },
  // Logo tam ortada kalsin diye isim yerlesimi etkilemez.
  name: { position: 'absolute', top: '50%', marginTop: 96, color: '#fff', fontSize: 32, fontWeight: 700 },
});
