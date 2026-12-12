import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function RootLayout() {
  const dark = useColorScheme() === 'dark';
  const base = dark ? DarkTheme : DefaultTheme;
  const { background } = Colors[dark ? 'dark' : 'light'];
  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, background } }}>
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="index" options={{ title: 'HavaTakip' }} />
        <Stack.Screen name="result" options={{ title: 'Yol ve hava' }} />
        <Stack.Screen name="handle-share" options={{ headerShown: false }} />
      </Stack>
    </ThemeProvider>
  );
}
