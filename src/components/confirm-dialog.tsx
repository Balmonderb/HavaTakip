import { Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useModalStatusBar } from '@/hooks/use-modal-status-bar';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  visible: boolean;
  title: string;
  text: string;
  confirmTitle: string;
  cancelTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Geri alinamayan bir islemden once sorar. `Alert` web'de dugme gostermedigi icin her platformda bu kullanilir. */
export function ConfirmDialog({ visible, title, text, confirmTitle, cancelTitle, onConfirm, onCancel }: Props) {
  const theme = useTheme();
  const onShow = useModalStatusBar();
  const insets = useSafeAreaInsets();
  const { scale } = useWindowDimensions();

  return (
    <Modal
      // Android: ekran boyutu ayari degisince acik pencere eski genislikte kalir, yeniden kurulur.
      key={Platform.OS === 'android' ? scale : undefined}
      transparent
      visible={visible}
      onShow={onShow}
      animationType="fade"
      onRequestClose={onCancel}>
      {/* Kutunun disina dokununca vazgecilir. Kutu bunun icinde degil kardesi: icinde olursa iOS ekran
          okuyucusu kutudaki dugmeleri gormez (bkz. app-header). */}
      <Pressable
        testID="confirm-backdrop"
        accessibilityLabel={cancelTitle}
        accessibilityRole="button"
        style={styles.backdrop}
        onPress={onCancel}
        // Bu olmazsa iOS ekran okuyucusu ogenin ortasina dokunur; orada kutu vardir.
        onAccessibilityTap={onCancel}
      />
      <View
        style={[
          styles.frame,
          { paddingTop: insets.top + Spacing.three, paddingBottom: insets.bottom + Spacing.three },
        ]}>
        {/* Kutu en fazla cerceve kadar buyur; buyuk yazida sigmayan metin ve dugmeler kaydirilir. */}
        <ScrollView
          testID="confirm-dialog"
          alwaysBounceVertical={false}
          persistentScrollbar
          style={[styles.box, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}
          contentContainerStyle={styles.content}>
          <ThemedText accessibilityRole="header" style={styles.title}>
            {title}
          </ThemedText>
          <ThemedText>{text}</ThemedText>
          <Button destructive testID="confirm-accept" title={confirmTitle} onPress={onConfirm} />
          <Button secondary testID="confirm-cancel" title={cancelTitle} onPress={onCancel} />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  frame: {
    ...StyleSheet.absoluteFill,
    // Kutunun disindaki dokunuslar arkadaki ogeye gecer.
    pointerEvents: 'box-none',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  box: {
    flexGrow: 0,
    flexShrink: 1,
    width: '100%',
    maxWidth: 420,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  content: { padding: Spacing.three, gap: Spacing.three },
  // Govde boyutunda: en buyuk yazi ayarinda uzun kelimeler satira sigsin.
  title: { fontWeight: 700 },
});
