import { StyleSheet, View, type ViewProps } from 'react-native';

import { Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Zeminden ayrilan yuvarlak koseli kutu. */
export function Card({ style, ...rest }: ViewProps) {
  const theme = useTheme();
  return <View style={[styles.card, { backgroundColor: theme.backgroundElement }, style]} {...rest} />;
}

const styles = StyleSheet.create({ card: { borderRadius: 18, ...Shadow.card } });
