import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = { title: string; onPress: () => void; busy?: boolean; secondary?: boolean };

export function Button({ title, onPress, busy = false, secondary = false }: Props) {
  const theme = useTheme();
  const color = secondary ? theme.text : theme.background;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: secondary ? theme.backgroundSelected : theme.accent },
        pressed && styles.pressed,
      ]}>
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <ThemedText style={[styles.title, { color }]}>{title}</ThemedText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: 10,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  title: { fontWeight: 600 },
});
