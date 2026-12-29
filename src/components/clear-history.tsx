import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useRecentTrips } from '@/hooks/use-recent-trips';
import { clearWidgetTrip } from '@/hooks/use-widget-trip';

type Props = {
  /** Silme bitince cagrilir. Liste bosalinca bu bilesen kalkabildigi icin hatayi ekran gosterir. */
  onDone: (cleared: boolean) => void;
};

/** Son aramalari ve widget'taki yolculugu, sorduktan sonra siler. */
export function ClearHistory({ onDone }: Props) {
  const { t } = useLanguage();
  const { clear } = useRecentTrips();
  const [asking, setAsking] = useState(false);

  async function confirm() {
    setAsking(false);
    // Ikisi de hata firlatmaz; ilki basarisiz olsa da ikincisi calisir. Once widget: tersi olsaydi
    // liste kalkinca "widget icin saklaniyor" satiri bir an gorunurdu.
    const widgetCleared = await clearWidgetTrip();
    const listCleared = await clear();
    onDone(widgetCleared && listCleared);
  }

  return (
    <>
      <Pressable
        testID="clear-history"
        accessibilityLabel={t.history.clearLabel}
        accessibilityRole="button"
        onPress={() => setAsking(true)}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <ThemedText type="small" themeColor="accent" style={styles.text}>
          {t.history.clear}
        </ThemedText>
      </Pressable>
      <ConfirmDialog
        visible={asking}
        title={t.history.confirmTitle}
        text={t.history.confirmText}
        confirmTitle={t.history.confirm}
        cancelTitle={t.history.cancel}
        onConfirm={confirm}
        onCancel={() => setAsking(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 48, flexShrink: 1, justifyContent: 'center', paddingVertical: Spacing.two },
  pressed: { opacity: 0.6 },
  text: { fontWeight: 600 },
});
