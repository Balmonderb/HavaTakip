import { usePathname, useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';

/** Tum ekranlarin ustunde sabit duran logo, geri tusu ve dil secimi. */
export function AppHeader() {
  const theme = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { language, setLanguage, t } = useLanguage();

  return (
    <View
      style={[
        styles.header,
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
        style={styles.logo}
      />
      <ThemedText accessibilityRole="header" style={styles.name}>
        HavaTakip
      </ThemedText>
      <Pressable
        accessibilityLabel={t.switchLanguage}
        accessibilityRole="button"
        onPress={() => setLanguage(language === 'tr' ? 'en' : 'tr')}
        style={styles.languages}>
        {(['tr', 'en'] as const).map((code) => (
          <View
            key={code}
            style={[
              styles.language,
              { backgroundColor: code === language ? theme.accent : theme.backgroundElement },
            ]}>
            <ThemedText type="smallBold" themeColor={code === language ? 'background' : 'textSecondary'}>
              {code.toUpperCase()}
            </ThemedText>
          </View>
        ))}
      </Pressable>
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
  back: { width: 44, height: 52, marginLeft: -Spacing.three, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 38, lineHeight: 42 },
  logo: { width: 36, height: 36, marginVertical: Spacing.two },
  name: { flex: 1, fontSize: 20, fontWeight: 700 },
  languages: { flexDirection: 'row', minHeight: 44, alignItems: 'center' },
  language: { paddingHorizontal: 10, paddingVertical: 6 },
});
