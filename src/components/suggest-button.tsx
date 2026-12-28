import { useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { FloatingButtonSize, Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';
import { planLimits } from '@/lib/departure';
import { whenLabel } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import {
  arrivalTarget,
  noSuggestionKey,
  suggestDeparture,
  suggestionExpired,
  withArrivalTarget,
  type ArrivalTarget,
  type Suggestion,
} from '@/lib/suggest';
import { planTrip, type TripRequest } from '@/lib/trip';
import { summarize } from '@/lib/trip-text';
import { FORECAST_DAYS } from '@/lib/weather';

type Result =
  | { kind: 'needPlaces' }
  | { kind: 'checking' }
  | { kind: 'none'; text: ReturnType<typeof noSuggestionKey> }
  /** `target`: varisa gore aranmissa, uygulaninca saklanacak hedef varis. */
  | { kind: 'found'; suggestion: Suggestion; target: ArrivalTarget | null }
  /** Uygula'ya basildiginda onerilen saat gecmisti; yeniden aranmasi istenir. */
  | { kind: 'expired' }
  | { kind: 'error'; error: unknown };

type Props = {
  /** Dokunuldugu anda formdaki yolculugu kurar; yer secilmemisse null. */
  build: () => TripRequest | null;
  /** Formun girdilerinden olusan anahtar; degisince eski sonuc gizlenir. */
  formKey: string;
  /** Formda secili cikis saati (ms); varis ya da "hemen" modunda null. */
  selectedDeparture: number | null;
  onApply: (departure: Date) => void;
};

/** Ana ekranin sol altindaki balon: secilen saatin yakinindaki en iyi havali kalkisi bulur. */
export function SuggestButton({ build, formKey: key, selectedDeparture, onApply }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [result, setResult] = useState<(Result & { for: string }) | null>(null);
  const latest = useRef(0);
  // Uygulanan onerinin hedef varisi; yalnizca ayni rota ve secili saat icin gecerlidir.
  const applied = useRef<ArrivalTarget | null>(null);
  // Form degistiyse eski oneri gecersizdir.
  const shown = result && result.for === key ? result : null;

  async function check() {
    const request = build();
    if (!request) return setResult({ kind: 'needPlaces', for: key });
    const id = ++latest.current;
    setResult({ kind: 'checking', for: key });
    try {
      // Oneri plan bolumunun sinirlari icinde kalsin: en erken saatten once olursa plan onu
      // kendiliginden ileri alir, ust siniri asarsa − ile saatler geri ziplar.
      const limits = planLimits(FORECAST_DAYS);
      const trip = withArrivalTarget(await planTrip(request), request, selectedDeparture, applied.current);
      const suggestion = suggestDeparture(trip, limits.min.getTime(), limits.max.getTime());
      if (id !== latest.current) return;
      if (!suggestion) return setResult({ kind: 'none', text: noSuggestionKey(trip), for: key });
      const target = trip.arriveBy ? arrivalTarget(request, suggestion.departure, trip.arriveBy) : null;
      setResult({ kind: 'found', suggestion, target, for: key });
    } catch (error) {
      if (id === latest.current) setResult({ kind: 'error', error, for: key });
    }
  }

  function apply({ suggestion, target }: Extract<Result, { kind: 'found' }>) {
    if (suggestionExpired(suggestion.departure, FORECAST_DAYS)) {
      setResult({ kind: 'expired', for: key });
      // Android'de kartin canli bolgesi okur; iOS'ta (VoiceOver) ayrica duyurulur.
      if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(t.planner.suggestExpired);
      return;
    }
    applied.current = target;
    onApply(suggestion.departure);
    setResult(null);
  }

  const bottom = insets.bottom + Spacing.three;
  return (
    <>
      {shown && (
        <View
          accessibilityLiveRegion="polite"
          style={[styles.card, { bottom: bottom + FloatingButtonSize + Spacing.two, backgroundColor: theme.background, borderColor: theme.accent }]}>
          <View style={styles.cardRow}>
            <View style={styles.grow}>
              {shown.kind === 'checking' && (
                <View style={styles.cardRow}>
                  <ActivityIndicator />
                  <ThemedText type="small">{t.planner.checking}</ThemedText>
                </View>
              )}
              {shown.kind === 'needPlaces' && <ThemedText type="small">{t.planner.needPlaces}</ThemedText>}
              {shown.kind === 'none' && <ThemedText type="small">{t.planner[shown.text]}</ThemedText>}
              {shown.kind === 'expired' && <ThemedText type="small">{t.planner.suggestExpired}</ThemedText>}
              {shown.kind === 'error' && (
                <ThemedText type="small" themeColor="error">
                  {errorMessage(shown.error, t)}
                </ThemedText>
              )}
              {shown.kind === 'found' && (
                <>
                  <ThemedText type="smallBold" themeColor="accent">
                    {t.result.suggest(whenLabel(shown.suggestion.departure, t))}
                  </ThemedText>
                  <ThemedText type="small">{summarize(shown.suggestion.points, t)}</ThemedText>
                </>
              )}
            </View>
            <Pressable
              accessibilityLabel={t.feedback.close}
              accessibilityRole="button"
              hitSlop={12}
              onPress={() => setResult(null)}>
              <ThemedText themeColor="textSecondary">✕</ThemedText>
            </Pressable>
          </View>
          {shown.kind === 'found' && (
            <Button title={t.planner.apply} onPress={() => apply(shown)} />
          )}
          {shown.kind === 'expired' && <Button title={t.planner.checkAgain} onPress={check} />}
        </View>
      )}

      <Pressable
        accessibilityLabel={t.planner.suggestOpen}
        accessibilityRole="button"
        onPress={check}
        style={({ pressed }) => [
          styles.balloon,
          { bottom, backgroundColor: theme.background, borderColor: theme.accent },
          pressed && styles.pressed,
        ]}>
        <ThemedText style={styles.icon}>💡</ThemedText>
        <ThemedText type="smallBold" themeColor="accent" numberOfLines={1} style={styles.label}>
          {t.planner.suggestOpen}
        </ThemedText>
      </Pressable>
    </>
  );
}

const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.2,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 3 },
  elevation: 6,
} as const;

const styles = StyleSheet.create({
  balloon: {
    position: 'absolute',
    left: Spacing.three,
    // Sagdaki geri bildirim balonuna yer birakir.
    maxWidth: '70%',
    height: FloatingButtonSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: FloatingButtonSize / 2,
    borderWidth: 1.5,
    ...shadow,
  },
  label: { flexShrink: 1 },
  icon: { fontSize: 22, lineHeight: 28 },
  pressed: { opacity: 0.8 },
  card: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    gap: Spacing.two,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    ...shadow,
  },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grow: { flex: 1, gap: 2 },
});
