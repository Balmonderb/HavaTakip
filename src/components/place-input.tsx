import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage } from '@/lib/http';
import { searchPlaces, type Place, type PlaceResult } from '@/lib/places';

/** `place`, kullanici listeden bir yer secene kadar bostur. */
export type PlaceField = { text: string; place: Place | null };

type Props = {
  label: string;
  placeholder: string;
  value: PlaceField;
  onChange: (value: PlaceField) => void;
};

type Results = { query: string; places: PlaceResult[]; error?: unknown };

const DEBOUNCE_MS = 400;
const MIN_QUERY_LENGTH = 3;

export function PlaceInput({ label, placeholder, value, onChange }: Props) {
  const theme = useTheme();
  const { language, t } = useLanguage();
  const [results, setResults] = useState<Results | null>(null);
  const query = value.place ? '' : value.text.trim();
  const searching = query.length >= MIN_QUERY_LENGTH;

  useEffect(() => {
    if (!searching) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const places = await searchPlaces(query, language, controller.signal);
        if (!controller.signal.aborted) setResults({ query, places });
      } catch (error) {
        if (!controller.signal.aborted) setResults({ query, places: [], error });
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, searching, language]);

  const current = searching && results?.query === query ? results : null;

  return (
    <View style={styles.container}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <TextInput
        accessibilityLabel={label}
        autoCorrect={false}
        onChangeText={(text) => onChange({ text, place: null })}
        placeholder={placeholder}
        placeholderTextColor={theme.textSecondary}
        selectTextOnFocus
        style={[
          styles.input,
          {
            color: theme.text,
            backgroundColor: theme.backgroundElement,
            borderColor: value.place ? theme.accent : theme.backgroundSelected,
          },
        ]}
        value={value.text}
      />
      {searching && !current && (
        <ThemedText type="small" themeColor="textSecondary">
          {t.form.searching}
        </ThemedText>
      )}
      {current && current.places.length === 0 && (
        <ThemedText type="small" themeColor={current.error ? 'error' : 'textSecondary'}>
          {current.error ? errorMessage(current.error, t) : t.form.noResults}
        </ThemedText>
      )}
      {current?.places.map(({ place, region }, i) => (
        <Pressable
          accessibilityRole="button"
          key={i}
          onPress={() => onChange({ text: place.name, place })}
          style={({ pressed }) => [
            styles.suggestion,
            { borderColor: theme.backgroundSelected },
            pressed && { backgroundColor: theme.backgroundSelected },
          ]}>
          <ThemedText type="small">{place.name}</ThemedText>
          {region && (
            <ThemedText testID="place-region" type="small" themeColor="textSecondary">
              {t.form.region}
            </ThemedText>
          )}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.one },
  input: { minHeight: 48, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, fontSize: 16 },
  suggestion: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
