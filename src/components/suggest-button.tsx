import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { FloatingButtonSize, Shadow, Spacing } from '@/constants/theme';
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

/**
 * Ana ekranin sol altindaki lamba: secilen saatin yakinindaki en iyi havali kalkisi bulur. Kart
 * acikken dugmede adi ve aciklamasi da yazar.
 */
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
      const target = arrivalTarget(request, suggestion.departure, trip);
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

  // Kaydirilmis kart kapaninca ya da icerigi degisince basa donulur; yoksa iOS'ta lamba gorunen
  // alanin disinda kalabilir.
  const scroll = useRef<ScrollViewInstance>(null);
  const kind = shown?.kind;
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [kind]);

  const bottom = insets.bottom + Spacing.three;
  return (
    // Kapaliyken yalnizca lamba kadardir, formun dokunuslarini almaz. Acikken ekran boyunca uzanir:
    // cok buyuk yazida kart ve dugme sigmazsa birlikte kayar. Ayni agac kalir ki dokununca dugme
    // yeniden kurulup ekran okuyucunun odagi kaybolmasin.
    <View
      collapsable={false}
      style={[
        styles.column,
        shown
          ? styles.open
          : [styles.closed, { bottom, backgroundColor: theme.backgroundElement }],
      ]}>
      <ScrollView
        ref={scroll}
        alwaysBounceVertical={false}
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
        contentContainerStyle={shown && [styles.content, { paddingBottom: bottom }]}>
        {shown && (
          <View
            accessibilityLiveRegion="polite"
            style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.accent }]}>
            <View style={styles.cardRow}>
              <View style={styles.grow}>
                {shown.kind === 'checking' && (
                  <View style={styles.cardRow}>
                    <ActivityIndicator color={theme.accent} />
                    <ThemedText type="small" style={styles.shrink}>
                      {t.planner.checking}
                    </ThemedText>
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
                <Icon name="x" color="textSecondary" size={22} />
              </Pressable>
            </View>
            {shown.kind === 'found' && <Button title={t.planner.apply} onPress={() => apply(shown)} />}
            {shown.kind === 'expired' && <Button title={t.planner.checkAgain} onPress={check} />}
          </View>
        )}

        <Pressable
          accessibilityLabel={t.planner.suggestOpen}
          accessibilityRole="button"
          onPress={check}
          style={({ pressed }) => [
            styles.balloon,
            { backgroundColor: theme.backgroundElement, borderColor: theme.line },
            shown && styles.balloonOpen,
            pressed && styles.pressed,
          ]}>
          <View style={[styles.lamp, { backgroundColor: shown ? theme.highlight : theme.lamp }]}>
            <Icon name="lamp" color={shown ? 'onHighlight' : 'lampIcon'} />
          </View>
          {shown && (
            <View style={styles.label}>
              <ThemedText type="smallBold">{t.planner.suggestOpen}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.help}>
                {t.planner.suggestHelp}
              </ThemedText>
            </View>
          )}
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { position: 'absolute', pointerEvents: 'box-none' },
  // ScrollView tasan golgeyi keser: kapaliyken golge disaridaki kutudadir, acikken iceride yeri vardir.
  closed: {
    left: Spacing.three,
    width: FloatingButtonSize,
    height: FloatingButtonSize,
    borderRadius: FloatingButtonSize / 2,
    ...Shadow.floating,
  },
  open: { top: 0, bottom: 0, left: 0, right: 0, justifyContent: 'flex-end' },
  scroll: { flexGrow: 0 },
  content: { gap: Spacing.two, padding: Spacing.three },
  balloon: {
    minWidth: FloatingButtonSize,
    minHeight: FloatingButtonSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 5,
    borderWidth: 1,
    borderRadius: FloatingButtonSize / 2,
  },
  balloonOpen: {
    alignSelf: 'flex-start',
    // Sagdaki geri bildirim dugmesine yer birakir.
    marginRight: FloatingButtonSize + Spacing.two,
    ...Shadow.floating,
  },
  lamp: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  label: { flexShrink: 1, paddingRight: 14 },
  help: { fontSize: 13, lineHeight: 17 },
  pressed: { opacity: 0.8 },
  card: { gap: 12, padding: Spacing.three, borderRadius: 18, borderWidth: 1.5, ...Shadow.floating },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grow: { flex: 1, gap: 2 },
  shrink: { flexShrink: 1 },
});
