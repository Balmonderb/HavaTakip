import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';
import { changeDay, timeSlots, toDate, type Departure } from '@/lib/departure';
import { formatDay, formatTime } from '@/lib/format';
import { FORECAST_DAYS } from '@/lib/weather';

type Props = { value: Departure; onChange: (value: Departure) => void };

export function DeparturePicker({ value, onChange }: Props) {
  const { t } = useLanguage();
  const slots = timeSlots(value.day);
  const dayLabel = (day: number) => {
    if (day === 0) return t.form.today;
    return day === 1 ? t.form.tomorrow : formatDay(toDate({ day, minutes: 0 }), t);
  };
  return (
    <View style={styles.container}>
      <ThemedText type="smallBold">{t.form.date}</ThemedText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {Array.from({ length: FORECAST_DAYS }, (_, day) => (
          <Chip
            key={day}
            label={dayLabel(day)}
            selected={day === value.day}
            onPress={() => onChange(changeDay(value, day))}
          />
        ))}
      </ScrollView>
      <ThemedText type="smallBold">{t.form.time}</ThemedText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {value.day === 0 && (
          <Chip
            label={t.form.now}
            selected={value.minutes === null}
            onPress={() => onChange({ day: 0, minutes: null })}
          />
        )}
        {slots.map((minutes) => (
          <Chip
            key={minutes}
            label={formatTime(new Date(2000, 0, 1, 0, minutes))}
            selected={minutes === value.minutes}
            onPress={() => onChange({ day: value.day, minutes })}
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
      style={[
        styles.chip,
        { backgroundColor: props.selected ? theme.accent : theme.backgroundElement },
      ]}>
      <ThemedText type="small" themeColor={props.selected ? 'background' : 'text'}>
        {props.label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  row: { gap: Spacing.two },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22 },
});
