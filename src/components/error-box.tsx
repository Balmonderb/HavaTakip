import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

/** Formdaki hata. Sekizgen yalnizca burada hata demektir, baska her yerde tehlikeli havayi gosterir. */
export function ErrorBox({ message }: { message: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: theme.errorSoft }]}>
      <Icon name="stop" color="error" size={22} />
      <ThemedText accessibilityRole="alert" type="small" themeColor="error" style={styles.message}>
        {message}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  message: { flex: 1 },
});
