import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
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
  /** Yazinin solundaki simge. */
  icon?: IconName;
};

export function Button({ title, onPress, busy = false, secondary = false, large = false, icon }: Props) {
  const theme = useTheme();
  const themeColor = secondary ? 'accent' : 'onAccent';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        large && styles.large,
        { backgroundColor: secondary ? theme.backgroundElement : theme.accent, borderColor: theme.accent },
        pressed && styles.pressed,
      ]}>
      {busy ? (
        <ActivityIndicator color={theme[themeColor]} />
      ) : (
        <>
          {icon && <Icon name={icon} color={themeColor} size={20} />}
          <ThemedText themeColor={themeColor} style={[styles.title, large && styles.largeTitle]}>
            {title}
          </ThemedText>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    gap: Spacing.two,
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  large: { minHeight: 60, borderRadius: 18 },
  largeTitle: { fontSize: 19, lineHeight: 24, fontWeight: 700 },
  pressed: { opacity: 0.7 },
  title: { flexShrink: 1, fontWeight: 600, textAlign: 'center' },
});
