import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { RouteMap } from '@/components/route-map';
import { ThemedText } from '@/components/themed-text';
import { SeverityColors, Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';
import { formatDay, formatDecimal, formatDuration, formatKm, formatTime } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import type { Strings } from '@/lib/strings';
import { planTrip, type Trip, type TripPoint, type TripRequest } from '@/lib/trip';
import { describe } from '@/lib/weather';
import { widgetTimeline } from '@/lib/widget-data';
import { updateTripWidget } from '@/widgets/update';

type State = { trip: Trip } | { error: unknown } | null;

function parseRequest(json: string | undefined): TripRequest | null {
  try {
    const request = JSON.parse(json ?? '') as TripRequest;
    return request.origin && request.destination && request.departure ? request : null;
  } catch {
    return null;
  }
}

const tripTitle = ({ origin, destination }: TripRequest) =>
  `${origin.name.split(',')[0]} → ${destination.name.split(',')[0]}`;

function summarize(points: TripPoint[], { result: t }: Strings): string {
  const count = (severity: TripPoint['severity']) =>
    points.filter((point) => point.severity === severity).length;
  const missing = count('unknown');
  const parts = [
    count('danger') > 0 && t.danger(count('danger')),
    count('caution') > 0 && t.caution(count('caution')),
    missing > 0 && t.missing(missing),
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : t.allGood;
}

function details({ weather }: TripPoint, t: Strings): string {
  if (!weather) return t.result.outOfRange;
  const { precipitation, precipitationProbability, snowfall, gusts, visibility } = weather;
  return [
    precipitation > 0 && t.result.precipitation(formatDecimal(precipitation, t)),
    precipitationProbability !== null && t.result.probability(precipitationProbability),
    snowfall > 0 && t.result.snowfall(formatDecimal(snowfall, t)),
    t.result.gusts(Math.round(gusts)),
    visibility !== null && visibility < 5000 && t.result.visibility(formatDecimal(visibility / 1000, t)),
  ]
    .filter(Boolean)
    .join(' · ');
}

export default function Result() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const params = useLocalSearchParams<{ trip?: string }>();
  const request = useMemo(() => parseRequest(params.trip), [params.trip]);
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
    planTrip(request).then(
      (trip) => active && setState({ trip }),
      (error) => active && setState({ error })
    );
    return () => {
      active = false;
    };
  }, [request, attempt]);

  const points = state && 'trip' in state ? state.trip.points : null;
  useEffect(() => {
    if (points && request) updateTripWidget(widgetTimeline(points, tripTitle(request), t));
  }, [points, request, t]);

  if (!request) {
    return (
      <View style={styles.center}>
        <ThemedText>{t.result.incomplete}</ThemedText>
      </View>
    );
  }
  if (!state) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <ThemedText type="small">{t.result.loading}</ThemedText>
      </View>
    );
  }
  if ('error' in state) {
    return (
      <View style={styles.center}>
        <ThemedText accessibilityRole="alert">{errorMessage(state.error, t)}</ThemedText>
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

  const { trip } = state;
  const start = trip.points[0].eta;
  const end = trip.points[trip.points.length - 1].eta;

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
            <ThemedText type="small">
              {formatDay(start, t)} {formatTime(start)} –{' '}
              {formatDay(end, t) !== formatDay(start, t) && `${formatDay(end, t)} `}
              {formatTime(end)} ·{' '}
              {formatKm(trip.distance)} · {formatDuration(trip.duration, t)}
            </ThemedText>
            <ThemedText type="smallBold">{summarize(trip.points, t)}</ThemedText>
          </View>
        }
        ListFooterComponent={
          <ThemedText type="small" themeColor="textSecondary" style={styles.footer}>
            {t.result.routeSource}: {trip.source === 'google' ? t.result.google : t.result.osrm}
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
