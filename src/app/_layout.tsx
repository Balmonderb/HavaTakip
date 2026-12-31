import Constants from 'expo-constants';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { OpeningScreen } from '@/components/opening-screen';
import { TextSizeProvider } from '@/components/text-size-provider';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { LanguageProvider, useLanguage } from '@/hooks/use-language';
import { useWidgetRefresh } from '@/hooks/use-widget-refresh';
import { setUserAgent, userAgentFor } from '@/lib/http';
import { setAppleRouter } from '@/lib/routing';
import { AppleRouting } from '../../modules/apple-routing';

setAppleRouter(AppleRouting);
if (Platform.OS !== 'web') setUserAgent(userAgentFor(Constants.expoConfig?.version));

export default function RootLayout() {
  return (
    <LanguageProvider>
      <TextSizeProvider>
        <AppShell />
      </TextSizeProvider>
    </LanguageProvider>
  );
}

function AppShell() {
  const { t, ready } = useLanguage();
  useWidgetRefresh();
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
        {/* Son eklenen gecerlidir: acilis ekrani kendi stilini uygulayabilsin diye ondan once durur. */}
        {Platform.OS === 'android' && <StatusBar style={dark ? 'light' : 'dark'} />}
        <OpeningScreen ready={ready} />
      </View>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({ shell: { flex: 1 } });
