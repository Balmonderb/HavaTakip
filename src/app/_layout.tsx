import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { OpeningScreen } from '@/components/opening-screen';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { LanguageProvider, useLanguage } from '@/hooks/use-language';
import { setAppleRouter } from '@/lib/routing';
import { AppleRouting } from '../../modules/apple-routing';

setAppleRouter(AppleRouting);

export default function RootLayout() {
  return (
    <LanguageProvider>
      <AppShell />
    </LanguageProvider>
  );
}

function AppShell() {
  const { t, ready } = useLanguage();
  const dark = useColorScheme() === 'dark';
  const base = dark ? DarkTheme : DefaultTheme;
  const { background } = Colors[dark ? 'dark' : 'light'];
  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, background } }}>
      <View style={[styles.shell, { backgroundColor: background }]}>
        {/* iOS'un saydam basligi icerigi ortuyordu; kendi basligimiz ekranin ustunde yer kaplar. */}
        <AppHeader />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" options={{ title: 'HavaTakip' }} />
          <Stack.Screen name="result" options={{ title: t.result.title }} />
          <Stack.Screen name="handle-share" />
        </Stack>
        <OpeningScreen ready={ready} />
      </View>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({ shell: { flex: 1 } });
