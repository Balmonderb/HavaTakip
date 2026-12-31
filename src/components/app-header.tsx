import { usePathname, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Tutorial } from '@/components/tutorial';
import { Shadow, Spacing } from '@/constants/theme';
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
        },
      ]}>
      {pathname === '/result' && (
        <Pressable
          accessibilityLabel={t.back}
          accessibilityRole="button"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={styles.back}>
          <Icon name="back" color="accent" size={28} />
        </Pressable>
      )}
      <Image
        accessibilityIgnoresInvertColors
        source={require('@/assets/images/logo.png')}
        style={styles.logo}
      />
      {/* Buyuk yazida dugmelerden kalan yere sigacak kadar kuculur; bolunurse baslik ekrani kaplar. */}
      <ThemedText accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={styles.name}>
        HavaTakip
      </ThemedText>
      <Pressable
        accessibilityLabel={t.tutorial.open}
        accessibilityRole="button"
        onPress={tutorial.show}
        style={({ pressed }) => [
          styles.helpButton,
          { backgroundColor: theme.backgroundSelected },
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
          { backgroundColor: theme.backgroundSelected },
          pressed && { opacity: 0.7 },
        ]}>
        <ThemedText type="smallBold">{language.toUpperCase()}</ThemedText>
        <Icon name="down" color="textSecondary" size={16} />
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
              backgroundColor: theme.backgroundElement,
              borderColor: theme.line,
            },
          ]}>
          {LANGUAGES.map(({ code, name }, index) => (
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
                index === 0 && styles.firstItem,
                index === LANGUAGES.length - 1 && styles.lastItem,
                (pressed || code === language) && { backgroundColor: theme.backgroundSelected },
              ]}>
              <ThemedText type="smallBold" themeColor="textSecondary" style={styles.code}>
                {code.toUpperCase()}
              </ThemedText>
              {/* En buyuk yazi boyutunda ad ekrana sigmazsa bolunmez, sigacak kadar kucultulur. */}
              <ThemedText numberOfLines={1} adjustsFontSizeToFit style={styles.menuName}>
                {name}
              </ThemedText>
              {code === language && <Icon name="check" color="accent" size={20} />}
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
  },
  back: { width: 44, height: 52, marginLeft: -Spacing.three, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 36, height: 36, marginVertical: Spacing.two },
  // Sabit satir yuksekligi yaziyla birlikte kuculmez: iOS'ta kuculen ad satirin altina kayardi.
  name: { flex: 1, fontSize: 20, lineHeight: undefined, fontWeight: 700 },
  helpButton: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: Spacing.two,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
  },
  backdrop: { flex: 1 },
  menu: {
    position: 'absolute',
    right: Spacing.three,
    minWidth: 220,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    ...Shadow.floating,
  },
  menuItem: { flexDirection: 'row', alignItems: 'center', minHeight: 50, paddingHorizontal: Spacing.three },
  // Secili satirin zemini menunun yuvarlak koselerinden tasmasin.
  firstItem: { borderTopLeftRadius: 18, borderTopRightRadius: 18 },
  lastItem: { borderBottomLeftRadius: 18, borderBottomRightRadius: 18 },
  code: { minWidth: 26, marginRight: 12 },
  // flex: 1 olmaz: menunun genisligi olculurken adi 0 genislikte sayar, buyuk yazida ad kaybolur.
  menuName: { flexGrow: 1, flexShrink: 1 },
});
