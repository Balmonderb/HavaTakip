import { useEffect, useEffectEvent, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';
import { useVoiceInput } from '@/hooks/use-voice-input';
import { errorMessage } from '@/lib/http';
import { searchPlaces, type Place } from '@/lib/places';
import type { VoiceError } from '@/lib/voice';

/** `place`, kullanici listeden bir yer secene kadar bostur. */
export type PlaceField = { text: string; place: Place | null };

type Props = {
  label: string;
  placeholder: string;
  value: PlaceField;
  onChange: (value: PlaceField) => void;
};

type Results = { query: string; places: Place[]; error?: unknown };

const DEBOUNCE_MS = 400;
const MIN_QUERY_LENGTH = 3;

export function PlaceInput({ label, placeholder, value, onChange }: Props) {
  const theme = useTheme();
  const { language, t } = useLanguage();
  const [results, setResults] = useState<Results | null>(null);
  const query = value.place ? '' : value.text.trim();
  const searching = query.length >= MIN_QUERY_LENGTH;
  // Taninan metin yazilmis gibi islenir: secili yer birakilir, arama ayni akistan calisir.
  const voice = useVoiceInput((text) => onChange({ text, place: null }));

  // Sesli giris hatasi ekran okuyucuya okunur. "Dinleniyor" okunmaz: mikrofon o anda aciktir ve
  // okunan metin tanimaya karisabilir; dinleme durumu dugmenin etiketinden anlasilir.
  const announceVoiceError = useEffectEvent((error: VoiceError) =>
    AccessibilityInfo.announceForAccessibility(t.voice[error])
  );
  useEffect(() => {
    if (voice.error) announceVoiceError(voice.error);
  }, [voice.error]);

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
      <View style={styles.row}>
        <TextInput
          accessibilityLabel={label}
          autoCorrect={false}
          onChangeText={(text) => {
            // Yazmaya baslayinca dinleme kesilir; gec gelen bir sonuc yazilani ezmesin.
            voice.cancel();
            voice.clearError();
            onChange({ text, place: null });
          }}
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
        {voice.available && (
          <Pressable
            accessibilityLabel={voice.listening ? t.voice.stop : t.voice.start(label)}
            accessibilityRole="button"
            accessibilityState={{ disabled: voice.busy }}
            disabled={voice.busy}
            hitSlop={4}
            onPress={voice.toggle}
            style={({ pressed }) => [
              styles.mic,
              {
                backgroundColor: voice.listening ? theme.accent : theme.backgroundElement,
                borderColor: voice.listening ? theme.accent : theme.backgroundSelected,
              },
              voice.busy && styles.micDisabled,
              pressed && { opacity: 0.7 },
            ]}>
            <ThemedText style={[styles.micIcon, voice.listening && { color: theme.background }]}>
              {voice.listening ? '■' : '🎤'}
            </ThemedText>
          </Pressable>
        )}
      </View>
      {voice.listening && (
        <ThemedText type="small" themeColor="accent">
          {t.voice.listening}
        </ThemedText>
      )}
      {voice.error && (
        <ThemedText type="small" themeColor="error">
          {t.voice[voice.error]}
        </ThemedText>
      )}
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
      {current?.places.map((place, i) => (
        <Pressable
          accessibilityRole="button"
          key={i}
          onPress={() => {
            // Dinleme suruyorsa kesilir; gec gelen bir sonuc secilen yeri silmesin.
            voice.cancel();
            onChange({ text: place.name, place });
          }}
          style={({ pressed }) => [
            styles.suggestion,
            { borderColor: theme.backgroundSelected },
            pressed && { backgroundColor: theme.backgroundSelected },
          ]}>
          <ThemedText type="small">{place.name}</ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.one },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  input: { flex: 1, minHeight: 48, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, fontSize: 16 },
  mic: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micDisabled: { opacity: 0.4 },
  micIcon: { fontSize: 20, lineHeight: 24 },
  suggestion: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
