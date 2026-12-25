import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Animated, Image, Platform, StyleSheet, Text } from 'react-native';

const VISIBLE_MS = 1200;
const FADE_MS = 350;

SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * Logolu acilis. Yerel acilis ekraniyla ayni renk ve konumu kullanir; Expo Go yerel ekrani
 * gostermedigi icin orada da logo bununla gorunur.
 */
export function OpeningScreen({ ready }: { ready: boolean }) {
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
      style={[StyleSheet.absoluteFill, styles.screen, { opacity }]}>
      {/* Mavi zeminde simgeler her temada acik renk; ekran kalkinca _layout'taki stil geri gelir. */}
      {Platform.OS === 'android' && <StatusBar style="light" />}
      <Image source={require('@/assets/images/splash-icon.png')} style={styles.logo} />
      <Text style={styles.name}>HavaTakip</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#1769C2' },
  logo: { width: 160, height: 160 },
  // Logo tam ortada kalsin diye isim yerlesimi etkilemez.
  name: { position: 'absolute', top: '50%', marginTop: 96, color: '#fff', fontSize: 32, fontWeight: 700 },
});
