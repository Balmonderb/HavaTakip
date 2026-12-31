import { useLocalSearchParams, type ErrorBoundaryProps } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { RouteMap } from '@/components/route-map';
import { ThemedText } from '@/components/themed-text';
import { SeverityColors, Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';
import { showTripOnWidget, widgetClears } from '@/hooks/use-widget-trip';
import { formatKm, formatTime } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import { parseTripRequest, planTrip, type Trip, type TripPoint } from '@/lib/trip';
import { arrivalNote, details, shareMessage, summarize, tripTimes, tripTitle } from '@/lib/trip-text';
import { describe } from '@/lib/weather';
import { widgetTimeline } from '@/lib/widget-data';

/**
 * `for`: hangi istegin sonucu oldugu; oneriyle yeni istek gelince eski sonuc gosterilmez.
 * `clears`: planlama baslarken `widgetClears()`; sonra gecmis silinirse yolculuk widget'a yazilmaz.
 */
type State = (({ trip: Trip; clears: number } | { error: unknown }) & { for: string }) | null;

/** Ekran cizilirken hata olursa Expo Router bunu gosterir; uygulama kapanmaz, baslik kullanilabilir. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const { t } = useLanguage();
  return (
    <View style={styles.center}>
      <ThemedText accessibilityRole="alert">{t.errors.unexpected}</ThemedText>
      <Button title={t.result.retry} onPress={() => retry()} />
    </View>
  );
}

export default function Result() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const params = useLocalSearchParams<{ trip?: string }>();
  const request = useMemo(() => parseTripRequest(params.trip), [params.trip]);
  const [state, setState] = useState<State>(null);
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const list = useRef<FlatList<TripPoint>>(null);

  const selectOnMap = useCallback((index: number) => {
    setSelected(index);
    list.current?.scrollToIndex({ index, viewPosition: 0.5 });
  }, []);

  useEffect(() => {
    if (!request) return;
    let active = true;
    const key = params.trip ?? '';
    const clears = widgetClears();
    planTrip(request).then(
      (trip) => active && setState({ trip, clears, for: key }),
      (error) => active && setState({ error, for: key })
    );
    return () => {
      active = false;
    };
  }, [request, params.trip, attempt]);

  const current = state?.for === params.trip ? state : null;
  const planned = current && 'trip' in current ? current : null;
  const points = planned?.trip.points;
  const clears = planned?.clears;

  useEffect(() => {
    if (points && request && clears !== undefined) {
      void showTripOnWidget(widgetTimeline(points, tripTitle(request), t), clears);
    }
  }, [points, request, t, clears]);

  if (!request) {
    return (
      <View style={styles.center}>
        <ThemedText>{t.result.incomplete}</ThemedText>
      </View>
    );
  }
  if (!current) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <ThemedText type="small">{t.result.loading}</ThemedText>
      </View>
    );
  }
  if ('error' in current) {
    return (
      <View style={styles.center}>
        <ThemedText accessibilityRole="alert">{errorMessage(current.error, t)}</ThemedText>
        <Button
          title={t.result.retry}
          onPress={() => {
            setState(null);
            setAttempt(attempt + 1);
          }}
        />
      </View>
    );
  }

  const { trip } = current;

  const share = () => {
    // Kullanici paylasimi iptal ederse de promise basariyla doner; hata yalnizca acilamazsa olur.
    Share.share({ message: shareMessage(request, trip, t) }).catch((error) =>
      console.warn('Paylaşılamadı:', error)
    );
  };

  return (
    <View style={styles.screen}>
      <View style={styles.map}>
        <RouteMap points={trip.points} selected={selected} onSelect={selectOnMap} />
      </View>
      <FlatList
        ref={list}
        // Tum satirlar olculmus olmali ki scrollToIndex calissin (en fazla 25 satir).
        initialNumToRender={trip.points.length}
        style={styles.list}
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.three }}
        data={trip.points}
        extraData={selected}
        keyExtractor={(_, i) => String(i)}
        ListHeaderComponent={
          <View style={styles.header}>
            <ThemedText style={styles.title} numberOfLines={2}>
              {tripTitle(request)}
            </ThemedText>
            <ThemedText type="small">{tripTimes(trip, t)}</ThemedText>
            {trip.arriveBy && (
              <ThemedText
                type="smallBold"
                themeColor={trip.late ? 'error' : 'text'}
                accessibilityRole={trip.late ? 'alert' : undefined}>
                {arrivalNote(trip, t)}
              </ThemedText>
            )}
            <ThemedText type="smallBold">{summarize(trip.points, t)}</ThemedText>
            <ThemedText testID="forecast-notice" type="small" themeColor="textSecondary">
              {t.result.notice}
            </ThemedText>
            <View style={styles.share}>
              <Button title={t.result.share} onPress={share} secondary />
            </View>
          </View>
        }
        ListFooterComponent={
          <ThemedText type="small" themeColor="textSecondary" style={styles.footer}>
            {t.result.routeSource}: {t.result[trip.source]}
            {'\n'}
            {t.result.weatherSource}: Open-Meteo.com
          </ThemedText>
        }
        renderItem={({ item, index }) => {
          const { icon, text } = describe(item.weather);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: index === selected }}
              onPress={() => setSelected(index)}
              style={[
                styles.row,
                { borderLeftColor: SeverityColors[item.severity] },
                index === selected && { backgroundColor: theme.backgroundSelected },
              ]}>
              <View style={styles.when}>
                <ThemedText type="smallBold">{formatTime(item.eta)}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {formatKm(item.distance)}
                </ThemedText>
              </View>
              <ThemedText style={styles.icon}>{icon}</ThemedText>
              <View style={styles.grow}>
                <ThemedText type="smallBold">
                  {item.weather && `${Math.round(item.weather.temperature)}° `}
                  {t.weather[text]}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {details(item, t)}
                </ThemedText>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: Spacing.four },
  map: { flex: 1 },
  list: { flex: 1 },
  header: { padding: Spacing.three, gap: Spacing.one },
  title: { fontSize: 18, fontWeight: 700 },
  share: { marginTop: Spacing.two },
  footer: { padding: Spacing.three },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderLeftWidth: 5,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 2,
  },
  when: { width: 62 },
  icon: { fontSize: 24, lineHeight: 32 },
  grow: { flex: 1 },
});
