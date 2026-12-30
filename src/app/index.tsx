import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ClearHistory } from '@/components/clear-history';
import { FeedbackButton } from '@/components/feedback-button';
import { PlaceInput, type PlaceField } from '@/components/place-input';
import { PrivacyLink } from '@/components/privacy-link';
import { SuggestButton } from '@/components/suggest-button';
import { ThemedText } from '@/components/themed-text';
import { TripPlanner } from '@/components/trip-planner';
import { FloatingButtonSize, MaxContentWidth, Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useRecentTrips } from '@/hooks/use-recent-trips';
import { useTheme } from '@/hooks/use-theme';
import { useWidgetTrip } from '@/hooks/use-widget-trip';
import { effectivePlan, nextQuarter, tripTimeRequest, type Plan, type TripTime } from '@/lib/departure';
import type { LatLon } from '@/lib/geo';
import type { RecentTrip } from '@/lib/history';
import { errorMessage, UserError } from '@/lib/http';
import { readSharedRoute, type LinkStop } from '@/lib/maps-link';
import { supportedAvoid, type Avoid } from '@/lib/routing';
import { searchPlaces, type Place } from '@/lib/places';
import { takeShared } from '@/lib/shared-inbox';
import type { Language } from '@/lib/strings';
import type { TripRequest } from '@/lib/trip';
import { FORECAST_DAYS } from '@/lib/weather';

const EMPTY: PlaceField = { text: '', place: null };

async function locate(stop: LinkStop, language: Language): Promise<Place> {
  if (stop.location) {
    const { latitude, longitude } = stop.location;
    return { latitude, longitude, name: stop.name ?? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}` };
  }
  const [match] = await searchPlaces(stop.name ?? '', language);
  if (!match) throw new UserError('linkPlaceNotFound');
  return { ...match.place, query: stop.name };
}

export default function TripForm() {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { language, t } = useLanguage();
  const { sharedAt } = useLocalSearchParams<{ sharedAt?: string }>();

  const [origin, setOrigin] = useState(EMPTY);
  const [destination, setDestination] = useState(EMPTY);
  const [via, setVia] = useState<(LatLon & { query?: string })[]>([]);
  const [avoid, setAvoid] = useState<Avoid[]>([]);
  const [planOpen, setPlanOpen] = useState(false);
  const [plan, setPlan] = useState<Plan>(() => ({ mode: 'depart', date: nextQuarter() }));
  // Plan bolumu kapaliyken yolculuk "hemen" baslar. Saat, gonderildigi anda gecerli araliga cekilir.
  const timeAt = (now = new Date()): TripTime =>
    planOpen ? { timing: plan.mode, date: effectivePlan(plan, FORECAST_DAYS, now).date } : { timing: 'now' };
  const { recent, unread, remember } = useRecentTrips();
  const { onWidget, emptied } = useWidgetTrip();
  const [clearFailed, setClearFailed] = useState(false);
  const [link, setLink] = useState('');
  const [importing, setImporting] = useState(false);
  const [notice, setNotice] = useState<{ hasOrigin: boolean; driving: boolean } | null>(null);
  const [error, setError] = useState<unknown>(null);
  // Arka arkaya iki link gelirse yalnizca sonuncusunun sonucu forma yazilir.
  const latestImport = useRef(0);

  async function importLink(text: string) {
    const id = ++latestImport.current;
    setImporting(true);
    setError(null);
    setNotice(null);
    try {
      const route = await readSharedRoute(text);
      const [from, to, ...stops] = await Promise.all([
        route.origin ? locate(route.origin, language) : null,
        locate(route.destination, language),
        ...route.via.map((stop) => locate(stop, language)),
      ]);
      if (id !== latestImport.current) return;
      setOrigin(from ? { text: from.name, place: from } : EMPTY);
      setDestination(to ? { text: to.name, place: to } : EMPTY);
      setVia(stops.flatMap((stop) => (stop ? [stop] : [])));
      setAvoid(route.avoid);
      setLink('');
      setNotice({ hasOrigin: from !== null, driving: route.driving });
    } catch (cause) {
      if (id === latestImport.current) setError(cause);
    } finally {
      if (id === latestImport.current) setImporting(false);
    }
  }

  // Dil degisince ayni paylasim yeniden islenmesin diye efektin bagimliligi degildir.
  const onShared = useEffectEvent((text: string) => importLink(text));
  useEffect(() => {
    const shared = sharedAt ? takeShared() : null;
    // Paylasim React disindan gelen bir olaydir.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (shared !== null) onShared(shared);
  }, [sharedAt]);

  /** Secili bir uc degisince linkten gelen ara noktalar anlamini yitirir. */
  function edit(setPlace: (value: PlaceField) => void, replacing: boolean) {
    return (value: PlaceField) => {
      setPlace(value);
      if (replacing) {
        setVia([]);
        setAvoid([]);
      }
      setError(null);
    };
  }

  /** Plan bolumunu acar / kapatir; gecmiste kalan secim `effectivePlan` ile one alinir. */
  function togglePlan() {
    setPlanOpen(!planOpen);
  }

  function showClearFailed(failed: boolean) {
    setClearFailed(failed);
    // Android'de canli bolge okur; iOS'ta (VoiceOver) ayrica duyurulur.
    if (failed && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(t.errors.clearHistory);
  }

  /** Son aramalardan birini forma yazar; kalkis zamani oldugu gibi kalir. */
  function pickRecent(trip: RecentTrip) {
    latestImport.current++; // devam eden bir link aktarimi formu ezmesin
    setImporting(false);
    setOrigin({ text: trip.origin.name, place: trip.origin });
    setDestination({ text: trip.destination.name, place: trip.destination });
    setVia(trip.via);
    setAvoid(trip.avoid);
    setNotice(null);
    setError(null);
  }

  const stops = origin.place && destination.place ? [origin.place, ...via, destination.place] : null;

  /** Formdaki yolculuk; baslangic ya da varis secilmemisse null. */
  function buildRequest(when: TripTime = timeAt()): TripRequest | null {
    if (!origin.place || !destination.place) return null;
    return { origin: origin.place, destination: destination.place, via, avoid, ...tripTimeRequest(when) };
  }
  // Kullanicinin secimiyle kurulur; zaman ilerleyince degismez, acik oneri gizlenmez.
  const formKey = JSON.stringify([origin.place, destination.place, via, avoid, planOpen && plan]);

  function submit(when: TripTime) {
    const trip = buildRequest(when);
    if (!trip || !origin.place || !destination.place) {
      setError(new UserError('pickPlaces'));
      return;
    }
    setError(null);
    setClearFailed(false);
    remember({ origin: origin.place, destination: destination.place, via, avoid });
    router.push({ pathname: '/result', params: { trip: JSON.stringify(trip) } });
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        // Alttaki balonlar son satirlari ortmesin: balonun alt boslugu + yuksekligi + ara bosluk.
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + Spacing.three + FloatingButtonSize + Spacing.four },
        ]}
        keyboardShouldPersistTaps="handled">
        <PlaceInput
          label={t.form.origin}
          placeholder={t.form.originPlaceholder}
          value={origin}
          onChange={edit(setOrigin, origin.place !== null)}
        />
        <PlaceInput
          label={t.form.destination}
          placeholder={t.form.destinationPlaceholder}
          value={destination}
          onChange={edit(setDestination, destination.place !== null)}
        />
        <ThemedText testID="search-note" type="small" themeColor="textSecondary" style={styles.searchNote}>
          {t.privacy.searchNote}
        </ThemedText>
        {via.length > 0 && (
          <View style={styles.via}>
            <ThemedText type="small" style={styles.grow}>
              {t.form.via(via.length)}
            </ThemedText>
            <Button secondary title={t.form.removeVia} onPress={() => setVia([])} />
          </View>
        )}

        {notice && (
          <ThemedText type="small">
            {notice.hasOrigin ? t.form.imported : t.form.importedNoOrigin}
            {!notice.driving && ` ${t.form.notDriving}`}
          </ThemedText>
        )}
        {avoid.length > 0 && (
          <ThemedText type="small">
            {t.form.avoid(avoid.map((name) => t.form.avoidNames[name]).join(', '))}
            {avoid.some((name) => !supportedAvoid().includes(name)) && ` ${t.form.avoidUnsupported}`}
          </ThemedText>
        )}
        {error !== null && (
          <ThemedText accessibilityRole="alert" type="small" themeColor="error">
            {errorMessage(error, t)}
          </ThemedText>
        )}
        <Button large title={t.planner.leaveNow} onPress={() => submit({ timing: 'now' })} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={planOpen ? t.planner.closePlan : t.planner.planLater}
          accessibilityState={{ expanded: planOpen }}
          onPress={togglePlan}
          style={({ pressed }) => [styles.planLink, pressed && { opacity: 0.6 }]}>
          <ThemedText type="small" themeColor="accent" style={styles.planLinkText}>
            {planOpen ? t.planner.closePlan : `${t.planner.planLater} ›`}
          </ThemedText>
        </Pressable>
        {planOpen && (
          <TripPlanner plan={plan} setPlan={setPlan} stops={stops} avoid={avoid} onSubmit={() => submit(timeAt())} />
        )}

        {/* Kayit okunamadiysa ya da silme basarisizsa silinecek bir sey gorunmese de dugme gorunur. */}
        {(recent.length > 0 || unread || onWidget || clearFailed) && (
          <View style={styles.recent}>
            <View style={styles.recentHeading}>
              {recent.length > 0 ? (
                <ThemedText type="smallBold" style={styles.recentTitle}>
                  {t.form.recent}
                </ThemedText>
              ) : (
                onWidget &&
                !emptied && (
                  <ThemedText testID="widget-trip-note" type="small" style={styles.recentTitle}>
                    {t.history.widgetOnly}
                  </ThemedText>
                )
              )}
              <ClearHistory onFailedChange={showClearFailed} />
            </View>
            {clearFailed && (
              <View collapsable={false} accessibilityLiveRegion="polite">
                <ThemedText
                  testID="clear-history-error"
                  accessibilityRole="alert"
                  type="small"
                  themeColor="error">
                  {errorMessage(new UserError('clearHistory'), t)}
                </ThemedText>
              </View>
            )}
            {recent.map((trip, i) => (
              <Pressable
                key={i}
                accessibilityRole="button"
                onPress={() => pickRecent(trip)}
                style={({ pressed }) => [
                  styles.recentRow,
                  { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
                ]}>
                <ThemedText type="small" numberOfLines={1}>
                  {trip.origin.name.split(',')[0]} → {trip.destination.name.split(',')[0]}
                </ThemedText>
                {trip.via.length > 0 && (
                  <ThemedText type="small" themeColor="textSecondary">
                    {t.form.recentVia(trip.via.length)}
                  </ThemedText>
                )}
              </Pressable>
            ))}
          </View>
        )}

        <View style={[styles.link, { borderColor: theme.backgroundSelected }]}>
          <ThemedText type="smallBold">{t.form.linkTitle}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t.form.linkHelp}
          </ThemedText>
          <TextInput
            accessibilityLabel={t.form.linkLabel}
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={setLink}
            placeholder="https://maps.app.goo.gl/…"
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
            value={link}
          />
          <Button secondary busy={importing} title={t.form.linkSubmit} onPress={() => importLink(link)} />
        </View>
        <PrivacyLink />
      </ScrollView>
      <SuggestButton
        build={() => buildRequest()}
        formKey={formKey}
        selectedDeparture={planOpen && plan.mode === 'depart' ? plan.date.getTime() : null}
        onApply={(date) => {
          // Gecmis oneri buraya gelmez: SuggestButton uygulamadan once kontrol eder, yeniden aratir.
          setPlan({ mode: 'depart', date });
          setPlanOpen(true);
        }}
      />
      <FeedbackButton />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  via: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grow: { flex: 1 },
  planLink: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: -Spacing.two },
  planLinkText: { fontWeight: 600 },
  searchNote: { marginTop: -Spacing.two },
  recent: { gap: Spacing.two },
  // Buyuk yazida dugme basligin yanina sigmazsa alt satira gecer.
  recentHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.three },
  recentTitle: { flexGrow: 1, flexShrink: 1 },
  recentRow: { minHeight: 48, justifyContent: 'center', borderRadius: 10, paddingHorizontal: 12, paddingVertical: Spacing.two },
  link: { gap: Spacing.two, borderTopWidth: 1, paddingTop: Spacing.three, marginTop: Spacing.two },
  input: { minHeight: 48, borderRadius: 10, paddingHorizontal: 12, fontSize: 16 },
});
