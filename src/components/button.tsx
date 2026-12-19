import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  title: string;
  onPress: () => void;
  busy?: boolean;
  secondary?: boolean;
  /** Ekranin ana eylemi icin daha buyuk dugme. */
  large?: boolean;
};

export function Button({ title, onPress, busy = false, secondary = false, large = false }: Props) {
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
        large && styles.large,
        { backgroundColor: secondary ? theme.backgroundSelected : theme.accent },
        pressed && styles.pressed,
      ]}>
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <ThemedText style={[styles.title, large && styles.largeTitle, { color }]}>{title}</ThemedText>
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
  large: { minHeight: 60, borderRadius: 14 },
  largeTitle: { fontSize: 19, lineHeight: 24, fontWeight: 700 },
  pressed: { opacity: 0.7 },
  title: { fontWeight: 600 },
});
