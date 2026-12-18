import { DatePicker, Host } from '@expo/ui/swift-ui';
import { datePickerStyle, environment, labelsHidden } from '@expo/ui/swift-ui/modifiers';
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/hooks/use-language';

import type { DateWheelProps } from './date-wheel.types';

/** iPhone'un kendi tarih-saat carki (Bugun · Pzt 14 Ara · 19 · 55), uygulamanin dilinde. */
export function DateWheel({ value, onChange, min, max }: DateWheelProps) {
  const { language } = useLanguage();
  return (
    <View style={styles.center}>
      <Host matchContents>
        <DatePicker
          selection={value}
          range={{ start: min, end: max }}
          displayedComponents={['date', 'hourAndMinute']}
          onDateChange={onChange}
          modifiers={[datePickerStyle('wheel'), labelsHidden(), environment('locale', language)]}
        />
      </Host>
    </View>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center', minHeight: 216, justifyContent: 'center' } });
