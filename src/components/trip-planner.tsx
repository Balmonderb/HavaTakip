import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import type { RouteDuration } from '@/hooks/use-route-duration';
import { useLanguage } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';
import {
  dayIndex,
  departureForArrival,
  estimatedArrival,
  nextQuarter,
  onDay,
  stepTime,
  type Plan,
  type Timing,
} from '@/lib/departure';
import { formatDay, formatDuration, formatTime, whenLabel } from '@/lib/format';
import { FORECAST_DAYS } from '@/lib/weather';

type Props = {
  plan: Plan;
  setPlan: Dispatch<SetStateAction<Plan>>;
  duration: RouteDuration;
  onSubmit: () => void;
};

/** "Sonra mi cikacaksin?" ile acilan bolum: cikis ya da varis saati, gun ve saat secimi. */
export function TripPlanner({ plan, setPlan, duration, onSubmit }: Props) {
  const theme = useTheme();
  const { t } = useLanguage();
  const [showDates, setShowDates] = useState(false);

  const now = new Date();
  const min = nextQuarter(now);
  const max = new Date(now.getTime() + (FORECAST_DAYS - 1) * 86_400_000);
  const day = dayIndex(plan.date, now);

  const modes: { key: Timing; label: string }[] = [
    { key: 'depart', label: t.planner.departMode },
    { key: 'arrive', label: t.planner.arriveMode },
  ];

  function pickDay(next: number) {
    setPlan((current) => ({ ...current, date: onDay(current.date, next, nextQuarter(), max) }));
  }

  function step(steps: number) {
    setPlan((current) => ({ ...current, date: stepTime(current.date, steps, nextQuarter(), max) }));
  }

  return (
    <View style={[styles.section, { backgroundColor: theme.backgroundElement }]}>
      <View accessibilityRole="tablist" style={[styles.segments, { backgroundColor: theme.backgroundSelected }]}>
        {modes.map(({ key, label }) => {
          const active = plan.mode === key;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setPlan((current) => ({ ...current, mode: key }))}
              style={[styles.segment, active && { backgroundColor: theme.background }]}>
              <ThemedText
                type="small"
                numberOfLines={1}
                adjustsFontSizeToFit
                themeColor={active ? 'accent' : 'textSecondary'}
                style={styles.bold}>
                {label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.chips}>
        <Chip label={t.form.today} selected={day === 0} onPress={() => pickDay(0)} />
        <Chip label={t.form.tomorrow} selected={day === 1} onPress={() => pickDay(1)} />
        <Chip
          label={day >= 2 ? formatDay(plan.date, t) : t.planner.pickDate}
          selected={day >= 2 || showDates}
          onPress={() => setShowDates((open) => !open)}
        />
      </View>
      {showDates && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dates}>
          {Array.from({ length: FORECAST_DAYS - 2 }, (_, i) => i + 2).map((d) => (
            <Chip
              key={d}
              label={formatDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + d), t)}
              selected={d === day}
              onPress={() => {
                pickDay(d);
                setShowDates(false);
              }}
            />
          ))}
        </ScrollView>
      )}

      <View style={styles.stepper}>
        <StepButton
          label="−"
          accessibilityLabel={t.planner.earlier}
          disabled={plan.date <= min}
          onStep={() => step(-1)}
        />
        <ThemedText
          accessibilityLabel={whenLabel(plan.date, t, now)}
          accessibilityLiveRegion="polite"
          style={styles.time}>
          {formatTime(plan.date)}
        </ThemedText>
        <StepButton label="+" accessibilityLabel={t.planner.later} disabled={plan.date >= max} onStep={() => step(1)} />
      </View>

      <DurationInfo plan={plan} duration={duration} />

      <Button title={t.planner.showPlan} onPress={onSubmit} />
    </View>
  );
}

/** Cikis secildiyse tahmini varis, varis secildiyse vurgulu kutuda gereken cikis saati. */
function DurationInfo({ plan, duration }: { plan: Plan; duration: RouteDuration }) {
  const theme = useTheme();
  const { t } = useLanguage();

  if (duration.status !== 'ready') {
    const text =
      duration.status === 'idle'
        ? t.planner.durationNeedsPlaces
        : duration.status === 'loading'
          ? t.planner.durationLoading
          : t.planner.durationFailed;
    return (
      <View style={styles.info}>
        {duration.status === 'loading' && <ActivityIndicator />}
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          {text}
        </ThemedText>
      </View>
    );
  }

  const travel = formatDuration(duration.seconds, t);
  if (plan.mode === 'depart') {
    const arrival = new Date(estimatedArrival(plan.date.getTime(), duration.seconds));
    return (
      <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
        {t.planner.estimatedArrival(whenLabel(arrival, t), travel)}
      </ThemedText>
    );
  }

  const { departure, late } = departureForArrival(plan.date.getTime(), duration.seconds);
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.highlight, { borderColor: late ? theme.error : theme.accent, backgroundColor: theme.background }]}>
      <ThemedText type="small" themeColor="textSecondary">
        {t.planner.leaveBy}
      </ThemedText>
      <ThemedText style={styles.leaveTime} themeColor={late ? 'error' : 'accent'}>
        {late ? t.planner.leaveNow : whenLabel(new Date(departure), t)}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
        {late ? t.planner.leaveByLate : t.planner.travelTime(travel)}
      </ThemedText>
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
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: props.selected ? theme.accent : theme.background },
        pressed && styles.pressed,
      ]}>
      <ThemedText type="small" themeColor={props.selected ? 'background' : 'text'} style={styles.bold}>
        {props.label}
      </ThemedText>
    </Pressable>
  );
}

const HOLD_DELAY_MS = 400;
const HOLD_REPEAT_MS = 90;

/** Dokununca bir adim; basili tutulunca saat hizla ilerler. */
function StepButton(props: { label: string; accessibilityLabel: string; disabled: boolean; onStep: () => void }) {
  const theme = useTheme();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onStep = useRef(props.onStep);
  useEffect(() => {
    onStep.current = props.onStep;
  });

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  function start() {
    onStep.current();
    const repeat = () => {
      onStep.current();
      timer.current = setTimeout(repeat, HOLD_REPEAT_MS);
    };
    timer.current = setTimeout(repeat, HOLD_DELAY_MS);
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{ disabled: props.disabled }}
      // `disabled` kullanilmaz: basili tutarken sinira gelinirse onPressOut gelmeyebilir.
      onPressIn={() => !props.disabled && start()}
      onPressOut={stop}
      style={({ pressed }) => [
        styles.stepButton,
        { backgroundColor: theme.background },
        (pressed || props.disabled) && styles.pressed,
      ]}>
      <ThemedText style={styles.stepLabel} themeColor="accent">
        {props.label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { borderRadius: 12, padding: Spacing.three, gap: Spacing.three },
  segments: { flexDirection: 'row', borderRadius: 10, padding: 3 },
  segment: { flex: 1, minHeight: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.two },
  bold: { fontWeight: 600 },
  chips: { flexDirection: 'row', gap: Spacing.two },
  dates: { gap: Spacing.two },
  chip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 20 },
  pressed: { opacity: 0.5 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepButton: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  stepLabel: { fontSize: 28, lineHeight: 32, fontWeight: 600 },
  time: { fontSize: 44, lineHeight: 52, fontWeight: 700, fontVariant: ['tabular-nums'] },
  info: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  center: { textAlign: 'center' },
  highlight: { borderWidth: 2, borderRadius: 12, padding: Spacing.three, alignItems: 'center', gap: Spacing.one },
  leaveTime: { fontSize: 24, lineHeight: 30, fontWeight: 700 },
});
