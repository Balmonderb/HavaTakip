import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';
import { formatDay, formatTime } from '@/lib/format';
import { FORECAST_DAYS } from '@/lib/weather';

import type { DateWheelProps } from './date-wheel.types';

const SLOT_MS = 30 * 60_000;

/** Android ve web icin: SwiftUI carki yok, gun ve yarim saatlik saat secimi. */
export function DateWheel({ value, onChange, min }: DateWheelProps) {
  const { t } = useLanguage();
  const today = new Date(min.getFullYear(), min.getMonth(), min.getDate());
  const dayOf = (date: Date) =>
    Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() - today.getTime()) / 86_400_000);
  const selectedDay = dayOf(value);
  const dayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() + selectedDay);
  const slots = Array.from({ length: 48 }, (_, i) => new Date(dayStart.getTime() + i * SLOT_MS)).filter(
    (slot) => slot >= min
  );
  const label = (day: number) =>
    day === 0 ? t.form.today : day === 1 ? t.form.tomorrow : formatDay(new Date(today.getFullYear(), today.getMonth(), today.getDate() + day), t);
  const pickDay = (day: number) => {
    const next = new Date(today.getFullYear(), today.getMonth(), today.getDate() + day, value.getHours(), value.getMinutes());
    onChange(next < min ? new Date(Math.ceil(min.getTime() / SLOT_MS) * SLOT_MS) : next);
  };
  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {Array.from({ length: FORECAST_DAYS }, (_, day) => (
          <Chip key={day} label={label(day)} selected={day === selectedDay} onPress={() => pickDay(day)} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {slots.map((slot) => (
          <Chip
            key={slot.getTime()}
            label={formatTime(slot)}
            selected={formatTime(slot) === formatTime(value)}
            onPress={() => onChange(slot)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function Chip(props: { label: string; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: props.selected }}
      onPress={props.onPress}
      style={[styles.chip, { backgroundColor: props.selected ? theme.accent : theme.backgroundElement }]}>
      <ThemedText type="small" themeColor={props.selected ? 'background' : 'text'}>
        {props.label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two, minHeight: 216, justifyContent: 'center' },
  row: { gap: Spacing.two, paddingHorizontal: Spacing.three },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22 },
});
