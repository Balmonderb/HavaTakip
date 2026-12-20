import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type AccessibilityActionEvent,
} from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useRouteDuration, type RouteDuration } from '@/hooks/use-route-duration';
import { useTheme } from '@/hooks/use-theme';
import {
  dayIndex,
  departureForArrival,
  estimatedArrival,
  nextQuarter,
  onDay,
  planLimits,
  stepTime,
  type Plan,
  type Timing,
} from '@/lib/departure';
import { formatDay, formatDuration, formatTime, whenLabel } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import { isPermanentRouteError } from '@/lib/route-estimate';
import type { Avoid, RouteStop } from '@/lib/routing';
import { FORECAST_DAYS } from '@/lib/weather';

type Props = {
  plan: Plan;
  setPlan: Dispatch<SetStateAction<Plan>>;
  /** Rota suresi icin duraklar; baslangic ya da varis secilmemisse null. */
  stops: RouteStop[] | null;
  avoid: Avoid[];
  onSubmit: () => void;
};

/** Saat etiketleri ve en erken saat bolum acikken de guncel kalsin diye. */
const TICK_MS = 15_000;

/** Yeni saati uygular; degismediyse ayni nesneyi dondurur ki bosuna yeniden cizilmesin. */
const withDate = (current: Plan, date: Date): Plan =>
  date.getTime() === current.date.getTime() ? current : { ...current, date };

/** "Sonra mi cikacaksin?" ile acilan bolum: cikis ya da varis saati, gun ve saat secimi. */
export function TripPlanner({ plan, setPlan, stops, avoid, onSubmit }: Props) {
  const theme = useTheme();
  const { t } = useLanguage();
  const [showDates, setShowDates] = useState(false);
  const [now, setNow] = useState(() => new Date());
  // Basili tutarken her adim ekran okuyucuya okunmasin.
  const [holding, setHolding] = useState(false);
  const duration = useRouteDuration(stops, avoid, plan);

  // Bolum acik dururken secili saat gecmise kaymasin: gecmisse bir sonraki ceyrek saate alinir.
  useEffect(() => {
    const id = setInterval(() => {
      const current = new Date();
      setNow(current);
      const earliest = nextQuarter(current);
      setPlan((p) => (p.date < earliest ? { ...p, date: earliest } : p));
    }, TICK_MS);
    return () => clearInterval(id);
  }, [setPlan]);

  const { min, max } = planLimits(FORECAST_DAYS, now);
  const day = dayIndex(plan.date, now);
  const liveRegion = holding ? 'none' : 'polite';
  const timeLabel = whenLabel(plan.date, t, now);

  // Basili tutarken saat okunmaz; birakilinca metin degismedigi icin canli bolge de okumaz.
  // Durulan saat bir kez duyurulur.
  const wasHolding = useRef(false);
  useEffect(() => {
    if (wasHolding.current && !holding) AccessibilityInfo.announceForAccessibility(timeLabel);
    wasHolding.current = holding;
  }, [holding, timeLabel]);

  const modes: { key: Timing; label: string }[] = [
    { key: 'depart', label: t.planner.departMode },
    { key: 'arrive', label: t.planner.arriveMode },
  ];

  function pickDay(next: number) {
    const limits = planLimits(FORECAST_DAYS);
    setPlan((current) => withDate(current, onDay(current.date, next, limits.min, limits.max)));
  }

  function step(steps: number) {
    const limits = planLimits(FORECAST_DAYS);
    setPlan((current) => withDate(current, stepTime(current.date, steps, limits.min, limits.max)));
  }

  /** Ekran okuyucuda saat ayarlanabilir bir oge: yukari / asagi kaydirma ceyrek saat kaydirir. */
  function onTimeAction(event: AccessibilityActionEvent) {
    if (event.nativeEvent.actionName === 'increment') step(1);
    if (event.nativeEvent.actionName === 'decrement') step(-1);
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
          onHoldChange={setHolding}
        />
        <ThemedText
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={plan.mode === 'depart' ? t.planner.departMode : t.planner.arriveMode}
          accessibilityValue={{ text: timeLabel }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={onTimeAction}
          accessibilityLiveRegion={liveRegion}
          style={styles.time}>
          {formatTime(plan.date)}
        </ThemedText>
        <StepButton
          label="+"
          accessibilityLabel={t.planner.later}
          disabled={plan.date >= max}
          onStep={() => step(1)}
          onHoldChange={setHolding}
        />
      </View>
      {plan.date >= max && (
        // Son gunde saat tahminin bittigi saate cekilir; sessizce kaymasin diye nedeni yazilir.
        <ThemedText
          type="small"
          themeColor="textSecondary"
          accessibilityLiveRegion={liveRegion}
          style={styles.center}>
          {t.planner.limitNote(whenLabel(max, t, now))}
        </ThemedText>
      )}

      <DurationInfo plan={plan} duration={duration} now={now} liveRegion={liveRegion} />

      <Button title={t.planner.showPlan} onPress={onSubmit} />
    </View>
  );
}

/** Cikis secildiyse tahmini varis, varis secildiyse vurgulu kutuda gereken cikis saati. */
function DurationInfo({
  plan,
  duration,
  now,
  liveRegion,
}: {
  plan: Plan;
  duration: RouteDuration;
  now: Date;
  liveRegion: 'none' | 'polite';
}) {
  const theme = useTheme();
  const { t } = useLanguage();

  if (duration.status === 'failed') {
    // Ayni yer ya da yol yok: kendi mesaji; tekrar denemek ise yaramaz.
    if (isPermanentRouteError(duration.error)) {
      return (
        <ThemedText type="small" themeColor="error" style={styles.center}>
          {errorMessage(duration.error, t)}
        </ThemedText>
      );
    }
    return (
      <View style={styles.failed}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          {t.planner.durationFailed}
        </ThemedText>
        <Button secondary title={t.result.retry} onPress={duration.retry} />
      </View>
    );
  }

  if (duration.status !== 'ready') {
    const text = duration.status === 'idle' ? t.planner.durationNeedsPlaces : t.planner.durationLoading;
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
      <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion={liveRegion} style={styles.center}>
        {t.planner.estimatedArrival(whenLabel(arrival, t, now), travel)}
      </ThemedText>
    );
  }

  const { departure, late } = departureForArrival(plan.date.getTime(), duration.seconds);
  return (
    <View
      accessibilityLiveRegion={liveRegion}
      style={[styles.highlight, { borderColor: late ? theme.error : theme.accent, backgroundColor: theme.background }]}>
      <ThemedText type="small" themeColor="textSecondary">
        {t.planner.leaveBy}
      </ThemedText>
      <ThemedText style={styles.leaveTime} themeColor={late ? 'error' : 'accent'}>
        {late ? t.planner.leaveNow : whenLabel(new Date(departure), t, now)}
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

/**
 * Dokununca bir adim; basili tutulunca saat hizla ilerler, sinira gelince durur. Ekran okuyucu
 * (TalkBack / VoiceOver) dokunmayi `activate` eylemi olarak gonderir, onPressIn gelmez: o yol
 * ayrica karsilanir.
 */
function StepButton(props: {
  label: string;
  accessibilityLabel: string;
  disabled: boolean;
  onStep: () => void;
  onHoldChange: (holding: boolean) => void;
}) {
  const theme = useTheme();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });

  const stop = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      latest.current.onHoldChange(false);
    }
    timer.current = null;
  };
  useEffect(() => stop, []);

  function start() {
    latest.current.onStep();
    const repeat = () => {
      // Sinira gelindiyse bosuna adim atip formu yeniden cizdirme.
      if (latest.current.disabled) return stop();
      latest.current.onStep();
      timer.current = setTimeout(repeat, HOLD_REPEAT_MS);
    };
    timer.current = setTimeout(() => {
      latest.current.onHoldChange(true);
      repeat();
    }, HOLD_DELAY_MS);
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{ disabled: props.disabled }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'activate' && !props.disabled) props.onStep();
      }}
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
  failed: { alignItems: 'center', gap: Spacing.two },
  info: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  center: { textAlign: 'center' },
  highlight: { borderWidth: 2, borderRadius: 12, padding: Spacing.three, alignItems: 'center', gap: Spacing.one },
  leaveTime: { fontSize: 24, lineHeight: 30, fontWeight: 700 },
});
