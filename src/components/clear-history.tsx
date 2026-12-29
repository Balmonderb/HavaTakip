import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useClearHistory } from '@/hooks/use-clear-history';
import { useLanguage } from '@/hooks/use-language';

type Props = {
  /** Silme baslarken false, basarisiz olursa true. Bu bilesen kalkabildigi icin hatayi ekran gosterir. */
  onFailedChange: (failed: boolean) => void;
};

/** Son aramalari ve widget'taki yolculugu, sorduktan sonra siler. */
export function ClearHistory({ onFailedChange }: Props) {
  const { t } = useLanguage();
  const clearHistory = useClearHistory();
  const [asking, setAsking] = useState(false);

  async function confirm() {
    setAsking(false);
    // Eski hata kalkar ki ikinci basarisizlik da yeni bir hata olarak okunsun.
    onFailedChange(false);
    if (!(await clearHistory())) onFailedChange(true);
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
