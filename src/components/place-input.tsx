import { StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTextSizeKey } from '@/hooks/use-text-size';
import { useTheme } from '@/hooks/use-theme';
import type { End, PlaceField } from '@/lib/places';

type Props = {
  end: End;
  label: string;
  placeholder: string;
  value: PlaceField;
  onChangeText: (text: string) => void;
};

/** Yer alani. Sonuclari `PlaceResults` gosterir; secilen yer kenarligin renginden anlasilir. */
export function PlaceInput({ end, label, placeholder, value, onChangeText }: Props) {
  const theme = useTheme();
  const textSizeKey = useTextSizeKey();

  return (
    <View style={styles.row}>
      <View style={styles.rail}>
        {end === 'origin' ? (
          <>
            <View style={[styles.mark, styles.ring, { borderColor: theme.accent }]} />
            <View style={[styles.line, { borderColor: theme.field }]} />
          </>
        ) : (
          <View style={[styles.mark, { backgroundColor: theme.highlight, borderColor: theme.lampIcon }]} />
        )}
      </View>
      <View style={styles.field}>
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
        <TextInput
          // Yazi boyutu ayari degisince ThemedText gibi yeniden kurulur; metin formda durur.
          key={textSizeKey}
          accessibilityLabel={label}
          autoCorrect={false}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.textSecondary}
          selectTextOnFocus
          style={[styles.input, { color: theme.text, borderColor: value.place ? theme.accent : theme.field }]}
          value={value.text}
        />
      </View>
    </View>
  );
}

/** Formda iki alanin arasindaki bosluk; noktali cizgi onu da gecip varis noktasina uzanir. */
export const PlaceInputGap = 12;

const MARK_TOP = 3;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  rail: { width: 14, alignItems: 'center' },
  mark: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, marginTop: MARK_TOP },
  ring: { borderWidth: 3.5 },
  line: {
    flex: 1,
    width: 0,
    borderLeftWidth: 2,
    borderStyle: 'dotted',
    marginTop: Spacing.one,
    marginBottom: -(PlaceInputGap + MARK_TOP - Spacing.one),
  },
  field: { flex: 1, gap: Spacing.one },
  input: { minHeight: 48, borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 12, fontSize: 16 },
});
