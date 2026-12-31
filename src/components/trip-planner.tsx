import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type AccessibilityActionEvent,
} from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useRouteDuration, type RouteDuration } from '@/hooks/use-route-duration';
import { useTheme } from '@/hooks/use-theme';
import {
  dayStart,
  departureForArrival,
  effectivePlan,
  estimatedArrival,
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

/**
 * "Sonra mi cikacaksin?" ile acilan bolum: cikis ya da varis saati, gun ve saat secimi. `plan`
 * kullanicinin secimidir; gosterilen ve gonderilen saat `effectivePlan` ile ondan turetilir.
 */
export function TripPlanner({ plan, setPlan, stops, avoid, onSubmit }: Props) {
  const theme = useTheme();
  const { t } = useLanguage();
  const [showDates, setShowDates] = useState(false);
  const [now, setNow] = useState(() => new Date());
  // Basili tutarken her adim ekran okuyucuya okunmasin.
  const [holding, setHolding] = useState(false);

  // Zaman ilerleyince yalnizca "simdi" guncellenir; secim yeniden yazilmaz. Arka plandan donunce
  // beklemeden guncellenir (zamanlayici arka planda durur).
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), TICK_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(new Date());
    });
    return () => {
      clearInterval(id);
      subscription.remove();
    };
  }, []);

  const current = effectivePlan(plan, FORECAST_DAYS, now);
  const { min, max, day } = current;
  const duration = useRouteDuration(stops, avoid, current, now);
  const liveRegion = holding ? 'none' : 'polite';
  const timeLabel = whenLabel(current.date, t, now);
  const announcement = current.atMax ? `${timeLabel}. ${t.planner.limitNote(timeLabel)}` : timeLabel;

  // Ekran okuyucuya saat tek yoldan duyurulur (iOS ve Android): ekran okuyucu eylemiyle atilan
  // adimdan ve basili tutma bitince. Istek sayaci artar, duyuru yeni saat cizildikten sonra yapilir.
  const [announceRequest, setAnnounceRequest] = useState(0);
  const latestAnnouncement = useRef(announcement);
  useEffect(() => {
    latestAnnouncement.current = announcement;
  });
  useEffect(() => {
    if (announceRequest > 0) AccessibilityInfo.announceForAccessibility(latestAnnouncement.current);
  }, [announceRequest]);
  const announce = () => setAnnounceRequest((n) => n + 1);

  function onHoldChange(next: boolean) {
    setHolding(next);
    if (!next) announce();
  }

  const modes: { key: Timing; label: string }[] = [
    { key: 'depart', label: t.planner.departMode },
    { key: 'arrive', label: t.planner.arriveMode },
  ];

  /** Secimi gecerli saatten baslatarak degistirir: gecmiste kalmis bir secim once one alinir. */
  function update(change: (date: Date, limits: { min: Date; max: Date }, at: Date) => Date) {
    const at = new Date();
    const limits = planLimits(FORECAST_DAYS, at);
    setPlan((selected) => withDate(selected, change(effectivePlan(selected, FORECAST_DAYS, at).date, limits, at)));
  }

  function pickDay(next: number) {
    update((date, limits, at) => onDay(date, next, limits.min, limits.max, at));
  }

  function step(steps: number) {
    update((date, limits) => stepTime(date, steps, limits.min, limits.max));
  }

  /** Ekran okuyucu eylemi: adim atilir ve yeni saat duyurulur. */
  function accessibleStep(steps: number) {
    step(steps);
    announce();
  }

  /**
   * Ekran okuyucuda saat ayarlanabilir bir oge: yukari / asagi kaydirma ceyrek saat kaydirir.
   * VoiceOver kaydirmadan sonra yeni degeri (`accessibilityValue`) kendisi okur; ayrica duyurulursa
   * saat iki kez okunur (iPhone'da denendi). TalkBack henuz denenmedi, Android'de duyuru kalir.
   */
  function onTimeAction(event: AccessibilityActionEvent) {
    const { actionName } = event.nativeEvent;
    const steps = actionName === 'increment' ? 1 : actionName === 'decrement' ? -1 : 0;
    if (steps === 0) return;
    if (Platform.OS === 'ios') step(steps);
    else accessibleStep(steps);
  }

  return (
    <Card style={styles.section}>
      <View accessibilityRole="tablist" style={[styles.segments, { backgroundColor: theme.backgroundSelected }]}>
        {modes.map(({ key, label }) => {
          const active = plan.mode === key;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setPlan((current) => ({ ...current, mode: key }))}
              style={[styles.segment, active && { backgroundColor: theme.accent }]}>
              <ThemedText
                type="small"
                numberOfLines={1}
                adjustsFontSizeToFit
                themeColor={active ? 'onAccent' : 'text'}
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
          label={day >= 2 ? formatDay(current.date, t) : t.planner.pickDate}
          selected={day >= 2 || showDates}
          onPress={() => setShowDates((open) => !open)}
        />
      </View>
      {showDates && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dates}>
          {Array.from({ length: FORECAST_DAYS - 2 }, (_, i) => i + 2).map((d) => (
            <Chip
              key={d}
              label={formatDay(dayStart(d, now), t)}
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
          disabled={current.atMin}
          onStep={() => step(-1)}
          onAccessibleStep={() => accessibleStep(-1)}
          onHoldChange={onHoldChange}
        />
        <ThemedText
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={plan.mode === 'depart' ? t.planner.departMode : t.planner.arriveMode}
          accessibilityValue={{ text: announcement }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={onTimeAction}
          // Cok buyuk yazida saat bolunmesin, + dugmesi ekrandan tasmasin.
          numberOfLines={1}
          adjustsFontSizeToFit
          style={styles.time}>
          {formatTime(current.date)}
        </ThemedText>
        <StepButton
          label="+"
          accessibilityLabel={t.planner.later}
          disabled={current.atMax}
          onStep={() => step(1)}
          onAccessibleStep={() => accessibleStep(1)}
          onHoldChange={onHoldChange}
        />
      </View>
      {current.atMax && (
        // Son gunde saat tahminin bittigi saate cekilir; sessizce kaymasin diye nedeni yazilir.
        // Ekran okuyucuya saatle birlikte duyurulur.
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          {t.planner.limitNote(whenLabel(max, t, now))}
        </ThemedText>
      )}

      <DurationInfo plan={current} duration={duration} now={now} liveRegion={liveRegion} />

      <Button title={t.planner.showPlan} onPress={onSubmit} />
    </Card>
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
        {duration.status === 'loading' && <ActivityIndicator color={theme.accent} />}
        <ThemedText type="small" themeColor="textSecondary" style={[styles.center, styles.shrink]}>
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
        { backgroundColor: props.selected ? theme.accent : theme.backgroundSelected },
        pressed && styles.pressed,
      ]}>
      <ThemedText type="small" themeColor={props.selected ? 'onAccent' : 'text'} style={[styles.bold, styles.center]}>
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
  /** Ekran okuyucunun `activate` eylemi: adim atilir ve yeni saat duyurulur. */
  onAccessibleStep: () => void;
  onHoldChange: (holding: boolean) => void;
}) {
  const theme = useTheme();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Basili tutma gercekten basladi mi: kisa dokunmanin birakilmasi basili tutmayi bitirmez.
  const held = useRef(false);
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (held.current) {
      held.current = false;
      latest.current.onHoldChange(false);
    }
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
      held.current = true;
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
        if (event.nativeEvent.actionName === 'activate' && !props.disabled) props.onAccessibleStep();
      }}
      // `disabled` kullanilmaz: basili tutarken sinira gelinirse onPressOut gelmeyebilir.
      onPressIn={() => !props.disabled && start()}
      onPressOut={stop}
      style={({ pressed }) => [
        styles.stepButton,
        { backgroundColor: theme.backgroundSelected },
        (pressed || props.disabled) && styles.pressed,
      ]}>
      {/* Isaret sabit boyutlu dugmeye sigsin; ekran okuyucu etiketi okur. */}
      <ThemedText maxFontSizeMultiplier={1.5} style={styles.stepLabel} themeColor="accent">
        {props.label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { padding: Spacing.three, gap: Spacing.three },
  segments: { flexDirection: 'row', borderRadius: 14, padding: 3 },
  segment: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.two },
  bold: { fontWeight: 600 },
  // Buyuk yazida sigmayan secenek alt satira gecer.
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  dates: { gap: Spacing.two },
  chip: { flexGrow: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22 },
  pressed: { opacity: 0.5 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  stepButton: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  stepLabel: { fontSize: 28, lineHeight: 32, fontWeight: 600 },
  // Telefonda satir yuksekligi verilmez: iOS'ta kuculen yaziyla birlikte kuculmez.
  time: { flexShrink: 1, fontSize: 44, lineHeight: Platform.select({ web: 52 }), fontWeight: 700, fontVariant: ['tabular-nums'] },
  failed: { alignItems: 'center', gap: Spacing.two },
  info: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  center: { textAlign: 'center' },
  shrink: { flexShrink: 1 },
  highlight: { borderWidth: 1.5, borderRadius: 14, padding: Spacing.three, alignItems: 'center', gap: Spacing.one },
  leaveTime: { fontSize: 24, lineHeight: 30, fontWeight: 700, textAlign: 'center' },
});
