import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { DeparturePicker } from '@/components/departure-picker';
import { PlaceInput, type PlaceField } from '@/components/place-input';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { toDate, type Departure } from '@/lib/departure';
import type { LatLon } from '@/lib/geo';
import { errorMessage, UserError } from '@/lib/http';
import { readSharedRoute, type LinkStop } from '@/lib/maps-link';
import { searchPlaces, type Place } from '@/lib/places';
import type { TripRequest } from '@/lib/trip';

const EMPTY: PlaceField = { text: '', place: null };

async function locate(stop: LinkStop): Promise<Place> {
  if (stop.location) {
    const { latitude, longitude } = stop.location;
    return { latitude, longitude, name: stop.name ?? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}` };
  }
  const [match] = await searchPlaces(stop.name ?? '');
  if (!match) throw new UserError(`Linkteki "${stop.name}" bulunamadı. Yeri elle arayın.`);
  return match;
}

export default function TripForm() {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { shared, sharedAt } = useLocalSearchParams<{ shared?: string; sharedAt?: string }>();

  const [origin, setOrigin] = useState(EMPTY);
  const [destination, setDestination] = useState(EMPTY);
  const [via, setVia] = useState<LatLon[]>([]);
  const [departure, setDeparture] = useState<Departure>({ day: 0, minutes: null });
  const [link, setLink] = useState('');
  const [importing, setImporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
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
        route.origin ? locate(route.origin) : null,
        locate(route.destination),
        ...route.via.map(locate),
      ]);
      if (id !== latestImport.current) return;
      setOrigin(from ? { text: from.name, place: from } : EMPTY);
      setDestination(to ? { text: to.name, place: to } : EMPTY);
      setVia(stops.flatMap((stop) => (stop ? [stop] : [])));
      setLink('');
      setNotice(
        [
          from ? 'Rota alındı. Kalkış zamanını seçin.' : 'Varış alındı. Linkte başlangıç yok, yukarıdan seçin.',
          !route.driving && 'Link araç rotası değil; araçla gidiş hesaplanacak.',
        ]
          .filter(Boolean)
          .join(' ')
      );
    } catch (cause) {
      if (id === latestImport.current) setError(errorMessage(cause));
    } finally {
      if (id === latestImport.current) setImporting(false);
    }
  }

  useEffect(() => {
    // Paylasim disaridan gelen bir olaydir; ekran parametresi degisince bir kez islenir.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (sharedAt) importLink(shared ?? '');
  }, [shared, sharedAt]);

  /** Secili bir uc degisince linkten gelen ara noktalar anlamini yitirir. */
  function edit(setPlace: (value: PlaceField) => void, replacing: boolean) {
    return (value: PlaceField) => {
      setPlace(value);
      if (replacing) setVia([]);
      setError(null);
    };
  }

  function submit() {
    if (!origin.place || !destination.place) {
      setError('Başlangıç ve varış için arama sonuçlarından bir yer seçin.');
      return;
    }
    const trip: TripRequest = {
      origin: origin.place,
      destination: destination.place,
      via,
      departure: toDate(departure).getTime(),
    };
    setError(null);
    router.push({ pathname: '/result', params: { trip: JSON.stringify(trip) } });
  }

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.four }]}
      keyboardShouldPersistTaps="handled">
      <PlaceInput
        label="Başlangıç"
        placeholder="Nereden?"
        value={origin}
        onChange={edit(setOrigin, origin.place !== null)}
      />
      <PlaceInput
        label="Varış"
        placeholder="Nereye?"
        value={destination}
        onChange={edit(setDestination, destination.place !== null)}
      />
      {via.length > 0 && (
        <View style={styles.via}>
          <ThemedText type="small" style={styles.grow}>
            Linkteki {via.length} ara noktadan geçilecek.
          </ThemedText>
          <Button secondary title="Kaldır" onPress={() => setVia([])} />
        </View>
      )}

      <DeparturePicker value={departure} onChange={setDeparture} />

      {notice && <ThemedText type="small">{notice}</ThemedText>}
      {error && (
        <ThemedText accessibilityRole="alert" type="small" themeColor="error">
          {error}
        </ThemedText>
      )}
      <Button title="Yol havasını göster" onPress={submit} />

      <View style={[styles.link, { borderColor: theme.backgroundSelected }]}>
        <ThemedText type="smallBold">Google Haritalar’dan rota al</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Rotayı Haritalar’da açıp HavaTakip ile paylaşın ya da linkini buraya yapıştırın.
        </ThemedText>
        <TextInput
          accessibilityLabel="Google Haritalar linki"
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={setLink}
          placeholder="https://maps.app.goo.gl/…"
          placeholderTextColor={theme.textSecondary}
          style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          value={link}
        />
        <Button secondary busy={importing} title="Linkteki rotayı al" onPress={() => importLink(link)} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  via: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grow: { flex: 1 },
  link: { gap: Spacing.two, borderTopWidth: 1, paddingTop: Spacing.three, marginTop: Spacing.two },
  input: { minHeight: 48, borderRadius: 10, paddingHorizontal: 12, fontSize: 16 },
});
