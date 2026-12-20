import { usePathname, useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Tutorial } from '@/components/tutorial';
import { Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';
import { useTutorial } from '@/hooks/use-tutorial';
import { LANGUAGES } from '@/lib/strings';

/** Bu genisligin (dp) altinda baslik sikistirilir; 320dp'de geri tusuyla birlikte de sigar. */
const COMPACT_WIDTH = 380;

/** Tum ekranlarin ustunde sabit duran logo, geri tusu ve dil secimi. */
export function AppHeader() {
  const theme = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { language, setLanguage, t, ready } = useLanguage();
  const tutorial = useTutorial(ready);
  const compact = useWindowDimensions().width < COMPACT_WIDTH;

  return (
    <View
      style={[
        styles.header,
        compact && styles.headerCompact,
        {
          paddingTop: insets.top,
          backgroundColor: theme.background,
          borderBottomColor: theme.backgroundSelected,
        },
      ]}>
      {pathname === '/result' && (
        <Pressable
          accessibilityLabel={t.back}
          accessibilityRole="button"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={styles.back}>
          <ThemedText themeColor="accent" style={styles.backIcon}>
            ‹
          </ThemedText>
        </Pressable>
      )}
      <Image
        accessibilityIgnoresInvertColors
        source={require('@/assets/images/logo.png')}
        style={[styles.logo, compact && styles.logoCompact]}
      />
      {/* Ad hic iki satira bolunmez: sigmazsa biraz kuculur (iOS/Android), web'de ... ile kesilir. */}
      <ThemedText
        accessibilityRole="header"
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        numberOfLines={1}
        style={styles.name}>
        HavaTakip
      </ThemedText>
      <Pressable
        accessibilityLabel={t.tutorial.open}
        accessibilityRole="button"
        onPress={tutorial.show}
        style={({ pressed }) => [
          styles.helpButton,
          { backgroundColor: theme.backgroundElement },
          pressed && { opacity: 0.7 },
        ]}>
        <ThemedText type="smallBold">?</ThemedText>
      </Pressable>
      {/* Iki dil var: acilir liste yerine EN | TR anahtari; secili olan vurgulanir. */}
      <View
        accessibilityLabel={t.switchLanguage}
        accessibilityRole="radiogroup"
        style={[styles.languageToggle, { backgroundColor: theme.backgroundElement }]}>
        {LANGUAGES.map(({ code, name }) => {
          const selected = code === language;
          return (
            <Pressable
              key={code}
              accessibilityLabel={name}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => {
                if (!selected) setLanguage(code);
              }}
              style={({ pressed }) => [
                styles.languageOption,
                compact && styles.languageOptionCompact,
                selected && { backgroundColor: theme.accent },
                pressed && !selected && { opacity: 0.7 },
              ]}>
              <ThemedText type="smallBold" style={selected && { color: theme.background }}>
                {code.toUpperCase()}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
      <Tutorial visible={tutorial.open} onClose={tutorial.close} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerCompact: { gap: 6 },
  back: { width: 44, height: 52, marginLeft: -Spacing.three, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 38, lineHeight: 42 },
  logo: { width: 36, height: 36, marginVertical: Spacing.two },
  // Kenar boslugu buyur, baslik yuksekligi (52) degismez.
  logoCompact: { width: 28, height: 28, marginVertical: 12 },
  name: { flex: 1, fontSize: 20, fontWeight: 700 },
  helpButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  languageToggle: { flexDirection: 'row', borderRadius: 22 },
  // 44pt dokunma alani (iOS/Android erisilebilirlik onerisi).
  languageOption: { minWidth: 48, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  languageOptionCompact: { minWidth: 44 },
});
