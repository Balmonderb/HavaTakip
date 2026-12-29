import { usePathname, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Tutorial } from '@/components/tutorial';
import { Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useModalStatusBar } from '@/hooks/use-modal-status-bar';
import { useTheme } from '@/hooks/use-theme';
import { useTutorial } from '@/hooks/use-tutorial';
import { LANGUAGES } from '@/lib/strings';

/** Tum ekranlarin ustunde sabit duran logo, geri tusu ve dil secimi. */
export function AppHeader() {
  const theme = useTheme();
  const onShow = useModalStatusBar();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { scale, width } = useWindowDimensions();
  const { language, setLanguage, t, ready } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const tutorial = useTutorial(ready);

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
      <Pressable
        accessibilityLabel={t.switchLanguage}
        accessibilityRole="button"
        accessibilityState={{ expanded: menuOpen }}
        onPress={() => setMenuOpen(true)}
        style={({ pressed }) => [
          styles.languageButton,
          { backgroundColor: theme.backgroundElement },
          pressed && { opacity: 0.7 },
        ]}>
        <ThemedText>{LANGUAGES.find((item) => item.code === language)?.flag}</ThemedText>
        <ThemedText type="smallBold">{language.toUpperCase()}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          ▾
        </ThemedText>
      </Pressable>

      <Modal
        // Android: ekran boyutu ayari degisince acik pencere eski genislikte kalir, yeniden kurulur.
        key={Platform.OS === 'android' ? scale : undefined}
        transparent
        visible={menuOpen}
        onShow={onShow}
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}>
        {/* Menunun disina dokununca kapanir. Menu bunun icinde degil kardesi: icinde olursa iOS ekran okuyucusu
            yalnizca "Kapat" ogesini gorur, dilleri gormez. */}
        <Pressable
          accessibilityLabel={t.feedback.close}
          accessibilityRole="button"
          style={styles.backdrop}
          onPress={() => setMenuOpen(false)}
          // Bu olmazsa iOS ekran okuyucusu ogenin ortasina dokunur; kucuk ekranda orada bir dil olabilir.
          onAccessibilityTap={() => setMenuOpen(false)}
        />
        <View
          accessibilityRole="menu"
          style={[
            styles.menu,
            {
              top: insets.top + 52,
              maxWidth: width - 2 * Spacing.three,
              backgroundColor: theme.background,
              borderColor: theme.backgroundSelected,
            },
          ]}>
          {LANGUAGES.map(({ code, flag, name }) => (
            <Pressable
              key={code}
              accessibilityRole="menuitem"
              accessibilityState={{ selected: code === language }}
              onPress={() => {
                setLanguage(code);
                setMenuOpen(false);
              }}
              style={({ pressed }) => [
                styles.menuItem,
                (pressed || code === language) && { backgroundColor: theme.backgroundSelected },
              ]}>
              <ThemedText style={styles.flag}>{flag}</ThemedText>
              {/* En buyuk yazi boyutunda ad ekrana sigmazsa bolunmez, sigacak kadar kucultulur. */}
              <ThemedText numberOfLines={1} adjustsFontSizeToFit style={styles.menuName}>
                {name}
              </ThemedText>
              {code === language && <ThemedText themeColor="accent">✓</ThemedText>}
            </Pressable>
          ))}
        </View>
      </Modal>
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
  back: { width: 44, height: 52, marginLeft: -Spacing.three, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 38, lineHeight: 42 },
  logo: { width: 36, height: 36, marginVertical: Spacing.two },
  name: { flex: 1, fontSize: 20, fontWeight: 700 },
  helpButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
  },
  backdrop: { flex: 1 },
  menu: {
    position: 'absolute',
    right: Spacing.three,
    minWidth: 180,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: Spacing.one,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  menuItem: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: Spacing.three },
  flag: { fontSize: 22, lineHeight: 28, marginRight: 12 },
  // flex: 1 olmaz: menunun genisligi olculurken adi 0 genislikte sayar, buyuk yazida ad kaybolur.
  menuName: { flexGrow: 1, flexShrink: 1 },
});
