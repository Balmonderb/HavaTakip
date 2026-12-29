import { useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useModalStatusBar } from '@/hooks/use-modal-status-bar';
import { useTheme } from '@/hooks/use-theme';

type Props = { visible: boolean; onClose: () => void };

/** Uygulamanin nasil kullanildigini adim adim anlatan tam ekran rehber. */
export function Tutorial({ visible, onClose }: Props) {
  const theme = useTheme();
  const onShow = useModalStatusBar();
  const insets = useSafeAreaInsets();
  const { scale } = useWindowDimensions();
  const { t } = useLanguage();
  const [step, setStep] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);
  const steps = t.tutorial.steps;
  const current = steps.at(Math.min(step, steps.length - 1))!;
  const last = step >= steps.length - 1;

  function finish() {
    onClose();
    setStep(0);
  }

  /** Baska adima gecer; yeni adim bastan okunur. */
  function goTo(next: number) {
    scroll.current?.scrollTo({ y: 0, animated: false });
    setStep(next);
  }

  return (
    <Modal
      // Android: ekran boyutu ayari degisince acik pencere eski genislikte kalir, yeniden kurulur.
      key={Platform.OS === 'android' ? scale : undefined}
      visible={visible}
      onShow={onShow}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={finish}>
      <View
        style={[
          styles.screen,
          {
            backgroundColor: theme.background,
            // pageSheet yalnizca iOS'ta vardir; Android'de pencere durum cubugunun altina uzanir.
            paddingTop: Platform.OS === 'android' ? insets.top : 0,
            paddingBottom: insets.bottom + Spacing.three,
          },
        ]}>
        <View style={styles.top}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.stepOf}>
            {t.tutorial.stepOf(step + 1, steps.length)}
          </ThemedText>
          {!last && (
            <Pressable accessibilityRole="button" onPress={finish} hitSlop={12}>
              <ThemedText themeColor="accent">{t.tutorial.skip}</ThemedText>
            </Pressable>
          )}
        </View>

        {/* Sigmayan metin (buyuk yazi, kucuk ekran) kaydirilir; ust satir, noktalar ve dugmeler
            yerinde kalir. Sigan icerik ortalanir ve kaymaz, iOS'ta asagi cekme pencereye gecer. */}
        <ScrollView
          ref={scroll}
          testID="tutorial-scroll"
          alwaysBounceVertical={false}
          persistentScrollbar
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}>
          <View style={styles.body} accessibilityLiveRegion="polite">
            <View style={[styles.iconCircle, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText style={styles.icon}>{current.icon}</ThemedText>
            </View>
            <ThemedText accessibilityRole="header" style={styles.title}>
              {current.title}
            </ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.text}>
              {current.body}
            </ThemedText>
          </View>
        </ScrollView>

        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {steps.map((item, index) => (
            <View
              key={item.icon}
              style={[styles.dot, { backgroundColor: index === step ? theme.accent : theme.backgroundSelected }]}
            />
          ))}
        </View>

        <View style={styles.actions}>
          {step > 0 && (
            <View style={styles.action}>
              <Button secondary title={t.tutorial.back} onPress={() => goTo(step - 1)} />
            </View>
          )}
          <View style={styles.action}>
            <Button
              title={last ? t.tutorial.start : t.tutorial.next}
              onPress={() => (last ? finish() : goTo(step + 1))}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: Spacing.four },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 56,
  },
  stepOf: { flexShrink: 1 },
  // Kaydirma cubugu ekranin kenarinda dursun, metnin uzerine gelmesin.
  scroll: { flex: 1, marginHorizontal: -Spacing.four },
  scrollContent: { flexGrow: 1, paddingHorizontal: Spacing.four },
  // `flex: 1` degil: icerik uzunsa yuksekligi kadar buyumeli ki kaydirilabilsin.
  body: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three },
  iconCircle: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 56, lineHeight: 68 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: 700, textAlign: 'center' },
  text: { fontSize: 17, lineHeight: 25, textAlign: 'center', maxWidth: 420 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: Spacing.four },
  dot: { width: 8, height: 8, borderRadius: 4 },
  actions: { flexDirection: 'row', gap: Spacing.two },
  action: { flex: 1 },
});
