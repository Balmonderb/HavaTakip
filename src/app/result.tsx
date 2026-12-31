import { useLocalSearchParams, type ErrorBoundaryProps } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { SeverityIcon } from '@/components/icon';
import { RouteMap } from '@/components/route-map';
import { ThemedText } from '@/components/themed-text';
import { WeatherIcon } from '@/components/weather-icon';
import { SheetOverlap, Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';
import { formatKm, formatTime } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import { parseTripRequest, planTrip, type Trip, type TripPoint } from '@/lib/trip';
import { arrivalNote, details, shareMessage, spokenPoint, summarize, tripStats, tripTitle } from '@/lib/trip-text';
import { describe, weatherIcon } from '@/lib/weather';
import { widgetTimeline } from '@/lib/widget-data';
import { updateTripWidget } from '@/widgets/update';

/** `for`: hangi istegin sonucu oldugu; oneriyle yeni istek gelince eski sonuc gosterilmez. */
type State = (({ trip: Trip } | { error: unknown }) & { for: string }) | null;

/** Sonuc yerine gosterilen ortali mesaj. Buyuk yazida sigmazsa kayar ki dugmeye ulasilsin. */
function Message({ children }: { children: ReactNode }) {
  return (
    <ScrollView alwaysBounceVertical={false} contentContainerStyle={styles.message}>
      {children}
    </ScrollView>
  );
}

/** Ekran cizilirken hata olursa Expo Router bunu gosterir; uygulama kapanmaz, baslik kullanilabilir. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const { t } = useLanguage();
  return (
    <Message>
      <ThemedText accessibilityRole="alert">{t.errors.unexpected}</ThemedText>
      <Button title={t.result.retry} onPress={() => retry()} />
    </Message>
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
    planTrip(request).then(
      (trip) => active && setState({ trip, for: key }),
      (error) => active && setState({ error, for: key })
    );
    return () => {
      active = false;
    };
  }, [request, params.trip, attempt]);

  const current = state?.for === params.trip ? state : null;
  const points = current && 'trip' in current ? current.trip.points : null;

  useEffect(() => {
    if (points && request) updateTripWidget(widgetTimeline(points, tripTitle(request), t));
  }, [points, request, t]);

  if (!request) {
    return (
      <Message>
        <ThemedText>{t.result.incomplete}</ThemedText>
      </Message>
    );
  }
  if (!current) {
    return (
      <Message>
        <ActivityIndicator size="large" color={theme.accent} />
        <ThemedText type="small">{t.result.loading}</ThemedText>
      </Message>
    );
  }
  if ('error' in current) {
    return (
      <Message>
        <ThemedText accessibilityRole="alert">{errorMessage(current.error, t)}</ThemedText>
        <Button
          title={t.result.retry}
          onPress={() => {
            setState(null);
            setAttempt(attempt + 1);
          }}
        />
      </Message>
    );
  }

  const { trip } = current;
  const stats = tripStats(trip, t);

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
      <View style={[styles.sheet, { backgroundColor: theme.background }]}>
        <FlatList
          ref={list}
          // Tum satirlar olculmus olmali ki scrollToIndex calissin (en fazla 25 satir).
          initialNumToRender={trip.points.length}
          contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.three }}
          data={trip.points}
          extraData={selected}
          keyExtractor={(_, i) => String(i)}
          ListHeaderComponent={
            <View style={styles.header}>
              <View>
                <ThemedText style={styles.title}>{tripTitle(request)}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {stats.departs}
                </ThemedText>
              </View>
              <View style={styles.stats}>
                {(['duration', 'distance', 'arrival'] as const).map((name) => (
                  <Card key={name} accessible style={styles.stat}>
                    <ThemedText type="small" themeColor="textSecondary" style={styles.statName}>
                      {t.result[name]}
                    </ThemedText>
                    <ThemedText style={styles.statValue}>{stats[name]}</ThemedText>
                  </Card>
                ))}
              </View>
              {trip.arriveBy && (
                <ThemedText
                  type="smallBold"
                  themeColor={trip.late ? 'error' : 'text'}
                  accessibilityRole={trip.late ? 'alert' : undefined}>
                  {arrivalNote(trip, t)}
                </ThemedText>
              )}
              <View style={styles.summary}>
                <ThemedText type="smallBold">{summarize(trip.points, t)}</ThemedText>
                <ThemedText testID="forecast-notice" type="small" themeColor="textSecondary">
                  {t.result.notice}
                </ThemedText>
              </View>
              <Button icon="share" title={t.result.share} onPress={share} secondary />
            </View>
          }
          ListFooterComponent={
            <ThemedText type="small" themeColor="textSecondary" style={styles.footer}>
              {t.result.routeSource}: {t.result[trip.source]}
              {'\n'}
              {t.result.weatherSource}: Open-Meteo.com
            </ThemedText>
          }
          renderItem={({ item, index }) => (
            <Pressable
              accessibilityLabel={spokenPoint(item, t)}
              accessibilityRole="button"
              accessibilityState={{ selected: index === selected }}
              onPress={() => setSelected(index)}
              style={[
                styles.row,
                { backgroundColor: index === selected ? theme.backgroundSelected : theme.backgroundElement },
                index === 0 ? styles.firstRow : { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.line },
                index === trip.points.length - 1 && styles.lastRow,
              ]}>
              <View style={[styles.bar, { backgroundColor: theme[item.severity] }]} />
              <View style={styles.when}>
                <ThemedText type="smallBold">{formatTime(item.eta)}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {formatKm(item.distance)}
                </ThemedText>
              </View>
              <WeatherIcon name={weatherIcon(item.weather)} />
              <View style={styles.grow}>
                <ThemedText type="smallBold">
                  {item.weather && `${Math.round(item.weather.temperature)}° `}
                  {t.weather[describe(item.weather).text]}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {details(item, t)}
                </ThemedText>
              </View>
              <SeverityIcon severity={item.severity} size={20} />
            </Pressable>
          )}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  message: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  map: { flex: 1 },
  // Haritanin ustune biner. Koseler listede degil burada: Android listenin icerigini kirpmayabilir.
  sheet: {
    flex: 1.4,
    marginTop: -SheetOverlap,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  header: { padding: Spacing.three, gap: 12 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: 700 },
  // Buyuk yazida sigmayan kutu alt satira gecer; yazi kesilmez.
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  stat: { flexGrow: 1, minWidth: '30%', maxWidth: '100%', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 10 },
  statName: { fontSize: 13, lineHeight: 18 },
  statValue: { fontSize: 17, lineHeight: 22, fontWeight: 700 },
  summary: { gap: Spacing.one },
  footer: { padding: Spacing.three },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: Spacing.three,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  firstRow: { borderTopLeftRadius: 18, borderTopRightRadius: 18 },
  lastRow: { borderBottomLeftRadius: 18, borderBottomRightRadius: 18 },
  bar: { width: 5, alignSelf: 'stretch', borderRadius: 3 },
  when: { width: 62 },
  grow: { flex: 1 },
});
