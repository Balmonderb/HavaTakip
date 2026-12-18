import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DateWheel } from '@/components/date-wheel';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';
import { nextQuarter, type TripTime } from '@/lib/departure';
import { formatDay, formatTime } from '@/lib/format';
import type { Strings } from '@/lib/strings';
import { FORECAST_DAYS } from '@/lib/weather';

type Tab = TripTime['timing'];

/** "Bugun 19:55", "Yarin 08:00" ya da "Per 17 Ara 08:00". */
export function whenLabel(date: Date, t: Strings, now = new Date()): string {
  const days = Math.round(
    (new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() -
      new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) /
      86_400_000
  );
  const day = days === 0 ? t.form.today : days === 1 ? t.form.tomorrow : formatDay(date, t);
  return `${day} ${formatTime(date)}`;
}

type Props = { value: TripTime; onChange: (value: TripTime) => void };

/** Formdaki zaman dugmesi; dokununca Simdi / Kalkis / Varis sekmeli saat secici acilir. */
export function TripTimeButton({ value, onChange }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>(value.timing);
  const [date, setDate] = useState(() => nextQuarter());

  const label =
    value.timing === 'now'
      ? t.planner.leaveNow
      : (value.timing === 'depart' ? t.planner.departAt : t.planner.arriveAt)(whenLabel(value.date, t));

  function show() {
    setTab(value.timing);
    const earliest = nextQuarter();
    setDate(value.timing !== 'now' && value.date > earliest ? value.date : earliest);
    setOpen(true);
  }

  function done() {
    onChange(tab === 'now' ? { timing: 'now' } : { timing: tab, date });
    setOpen(false);
  }

  const now = new Date();
  const max = new Date(now.getTime() + FORECAST_DAYS * 86_400_000);
  const tabs: { key: Tab; label: string }[] = [
    { key: 'now', label: t.planner.nowTab },
    { key: 'depart', label: t.planner.leaveTab },
    { key: 'arrive', label: t.planner.arriveTab },
  ];

  return (
    <>
      <Pressable
        accessibilityHint={t.planner.choose}
        accessibilityRole="button"
        onPress={show}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: theme.backgroundElement },
          pressed && { opacity: 0.7 },
        ]}>
        <ThemedText style={styles.clock}>🕒</ThemedText>
        <ThemedText style={styles.grow}>{label}</ThemedText>
        <ThemedText themeColor="textSecondary">▾</ThemedText>
      </Pressable>

      <Modal transparent visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable accessibilityLabel={t.planner.cancel} style={styles.backdrop} onPress={() => setOpen(false)} />
        <View style={[styles.sheet, { backgroundColor: theme.background, paddingBottom: insets.bottom }]}>
          <View accessibilityRole="tablist" style={styles.tabs}>
            {tabs.map(({ key, label: text }) => {
              const active = key === tab;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => setTab(key)}
                  style={styles.tab}>
                  <ThemedText style={styles.tabText} themeColor={active ? 'accent' : 'textSecondary'}>
                    {text}
                  </ThemedText>
                  <View style={[styles.underline, active && { backgroundColor: theme.accent }]} />
                </Pressable>
              );
            })}
          </View>

          {tab === 'now' ? (
            <View style={styles.nowHint}>
              <ThemedText themeColor="textSecondary" style={styles.center}>
                {t.planner.nowHint}
              </ThemedText>
            </View>
          ) : (
            <DateWheel value={date} onChange={setDate} min={now} max={max} />
          )}

          <View style={[styles.footer, { borderColor: theme.backgroundSelected }]}>
            <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={styles.footerButton}>
              <ThemedText>{t.planner.cancel}</ThemedText>
            </Pressable>
            <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} />
            <Pressable accessibilityRole="button" onPress={done} style={styles.footerButton}>
              <ThemedText themeColor="accent" style={styles.bold}>
                {t.planner.done}
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 52,
    borderRadius: 12,
    paddingHorizontal: Spacing.three,
  },
  clock: { fontSize: 18 },
  grow: { flex: 1, fontWeight: 600 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: 'hidden',
  },
  tabs: { flexDirection: 'row', paddingTop: Spacing.two },
  tab: { flex: 1, alignItems: 'center', paddingTop: Spacing.three, gap: Spacing.three },
  tabText: { fontSize: 17, fontWeight: 600 },
  underline: { height: 3, alignSelf: 'stretch', marginHorizontal: Spacing.three, borderRadius: 2 },
  nowHint: { minHeight: 216, justifyContent: 'center', paddingHorizontal: Spacing.four },
  center: { textAlign: 'center' },
  footer: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, marginTop: Spacing.two },
  footerButton: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  divider: { width: StyleSheet.hairlineWidth },
  bold: { fontWeight: 600 },
});
