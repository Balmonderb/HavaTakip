import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ErrorBox } from '@/components/error-box';
import { FeedbackButton } from '@/components/feedback-button';
import { PlaceInput, PlaceInputGap } from '@/components/place-input';
import { PlaceResults } from '@/components/place-results';
import { SuggestButton } from '@/components/suggest-button';
import { ThemedText } from '@/components/themed-text';
import { TripPlanner } from '@/components/trip-planner';
import { FloatingButtonSize, MaxContentWidth, Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { usePlaceSearch } from '@/hooks/use-place-search';
import { useRecentTrips } from '@/hooks/use-recent-trips';
import { useTextSizeKey } from '@/hooks/use-text-size';
import { useTheme } from '@/hooks/use-theme';
import { effectivePlan, nextQuarter, tripTimeRequest, type Plan, type TripTime } from '@/lib/departure';
import type { LatLon } from '@/lib/geo';
import type { RecentTrip } from '@/lib/history';
import { errorMessage, UserError } from '@/lib/http';
import { readSharedRoute, type LinkStop } from '@/lib/maps-link';
import { supportedAvoid, type Avoid } from '@/lib/routing';
import { searchPlaces, searchTarget, type End, type Place, type PlaceField } from '@/lib/places';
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
  const textSizeKey = useTextSizeKey();
  const insets = useSafeAreaInsets();
  const { language, t } = useLanguage();
  const { sharedAt } = useLocalSearchParams<{ sharedAt?: string }>();

  const [origin, setOrigin] = useState(EMPTY);
  const [destination, setDestination] = useState(EMPTY);
  const [lastTyped, setLastTyped] = useState<End>('origin');
  // Tek arama ve tek sonuc karti: son yazilan alani izler.
  const target = searchTarget(lastTyped, origin, destination);
  const search = usePlaceSearch(target === 'origin' ? origin : destination, language);
  const [via, setVia] = useState<(LatLon & { query?: string })[]>([]);
  const [avoid, setAvoid] = useState<Avoid[]>([]);
  const [planOpen, setPlanOpen] = useState(false);
  const [plan, setPlan] = useState<Plan>(() => ({ mode: 'depart', date: nextQuarter() }));
  // Plan bolumu kapaliyken yolculuk "hemen" baslar. Saat, gonderildigi anda gecerli araliga cekilir.
  const timeAt = (now = new Date()): TripTime =>
    planOpen ? { timing: plan.mode, date: effectivePlan(plan, FORECAST_DAYS, now).date } : { timing: 'now' };
  const { recent, remember } = useRecentTrips();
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
  function edit(end: End, value: PlaceField) {
    const [current, setPlace] = end === 'origin' ? [origin, setOrigin] : [destination, setDestination];
    setPlace(value);
    if (current.place) {
      setVia([]);
      setAvoid([]);
    }
    setError(null);
  }

  function type(end: End, text: string) {
    setLastTyped(end);
    edit(end, { text, place: null });
  }

  /** Plan bolumunu acar / kapatir; gecmiste kalan secim `effectivePlan` ile one alinir. */
  function togglePlan() {
    setPlanOpen(!planOpen);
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
        <Card style={styles.form}>
          <PlaceInput
            end="origin"
            label={t.form.origin}
            placeholder={t.form.originPlaceholder}
            value={origin}
            onChangeText={(text) => type('origin', text)}
          />
          <PlaceInput
            end="destination"
            label={t.form.destination}
            placeholder={t.form.destinationPlaceholder}
            value={destination}
            onChangeText={(text) => type('destination', text)}
          />
        </Card>
        <PlaceResults search={search} onPick={(place) => edit(target, { text: place.name, place })} />
        {via.length > 0 && (
          <View style={styles.via}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.viaText}>
              {t.form.via(via.length)}
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              onPress={() => setVia([])}
              style={({ pressed }) => [styles.textButton, pressed && styles.pressed]}>
              <ThemedText type="smallBold" themeColor="accent">
                {t.form.removeVia}
              </ThemedText>
            </Pressable>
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
        {error !== null && <ErrorBox message={errorMessage(error, t)} />}
        <Button large title={t.planner.leaveNow} onPress={() => submit({ timing: 'now' })} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={planOpen ? t.planner.closePlan : t.planner.planLater}
          accessibilityState={{ expanded: planOpen }}
          onPress={togglePlan}
          style={({ pressed }) => [styles.planLink, pressed && styles.pressed]}>
          <ThemedText themeColor="accent" style={styles.planLinkText}>
            {planOpen ? t.planner.closePlan : `${t.planner.planLater} ›`}
          </ThemedText>
        </Pressable>
        {planOpen && (
          <TripPlanner plan={plan} setPlan={setPlan} stops={stops} avoid={avoid} onSubmit={() => submit(timeAt())} />
        )}

        {recent.length > 0 && (
          <View style={styles.recent}>
            <ThemedText style={styles.heading}>{t.form.recent}</ThemedText>
            <Card style={styles.recentCard}>
              {recent.map((trip, i) => (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  onPress={() => pickRecent(trip)}
                  style={({ pressed }) => [
                    styles.recentRow,
                    i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.line },
                    pressed && styles.pressed,
                  ]}>
                  <ThemedText style={styles.recentName}>
                    {trip.origin.name.split(',')[0]} → {trip.destination.name.split(',')[0]}
                  </ThemedText>
                  {trip.via.length > 0 && (
                    <ThemedText type="small" themeColor="textSecondary">
                      {t.form.recentVia(trip.via.length)}
                    </ThemedText>
                  )}
                </Pressable>
              ))}
            </Card>
          </View>
        )}

        <Card style={styles.link}>
          <ThemedText style={styles.heading}>{t.form.linkTitle}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t.form.linkHelp}
          </ThemedText>
          <TextInput
            key={textSizeKey}
            accessibilityLabel={t.form.linkLabel}
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={setLink}
            placeholder="https://maps.app.goo.gl/…"
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, { color: theme.text, backgroundColor: theme.background, borderColor: theme.field }]}
            value={link}
          />
          <Button secondary icon="link" busy={importing} title={t.form.linkSubmit} onPress={() => importLink(link)} />
        </Card>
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
  form: { gap: PlaceInputGap, padding: Spacing.three },
  // Buyuk yazida sigmayan ikinci oge alt satira gecer.
  via: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.two, marginVertical: -Spacing.two },
  viaText: { flexGrow: 1, flexShrink: 1 },
  textButton: { minWidth: 44, minHeight: 44, alignItems: 'flex-end', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  planLink: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: -Spacing.two },
  planLinkText: { fontWeight: 600, textAlign: 'center' },
  heading: { fontSize: 17, fontWeight: 700 },
  recent: { gap: Spacing.two },
  recentCard: { paddingHorizontal: Spacing.three },
  recentRow: {
    minHeight: 52,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    alignContent: 'center',
    columnGap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  recentName: { flexGrow: 1, flexShrink: 1 },
  link: { gap: 10, padding: Spacing.three },
  input: { minHeight: 48, borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 12, fontSize: 16 },
});
