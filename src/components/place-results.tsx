import { Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import type { PlaceSearch } from '@/hooks/use-place-search';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage } from '@/lib/http';
import { splitPlaceName, type Place } from '@/lib/places';

/** Formun altindaki kart: yer aramasinin sonuclari ya da durumu. */
export function PlaceResults({ search, onPick }: { search: PlaceSearch; onPick: (place: Place) => void }) {
  const theme = useTheme();
  const { t } = useLanguage();

  if (search.status === 'idle') return null;
  if (search.status !== 'ready' || search.places.length === 0) {
    return (
      <Card style={styles.message}>
        <ThemedText type="small" themeColor={search.status === 'failed' ? 'error' : 'textSecondary'}>
          {search.status === 'searching' && t.form.searching}
          {search.status === 'failed' && errorMessage(search.error, t)}
          {search.status === 'ready' && t.form.noResults}
        </ThemedText>
      </Card>
    );
  }

  return (
    <Card style={styles.list}>
      {search.places.map(({ place, region }, i) => {
        const { title, detail } = splitPlaceName(place.name);
        return (
          <Pressable
            accessibilityRole="button"
            key={i}
            onPress={() => onPick(place)}
            style={({ pressed }) => [
              styles.row,
              i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.line },
              pressed && styles.pressed,
            ]}>
            <Icon name="pin" color="accent" size={22} />
            <View style={styles.texts}>
              <View style={styles.titleRow}>
                <ThemedText type="smallBold" style={styles.title}>
                  {title}
                </ThemedText>
                {region && (
                  <ThemedText
                    testID="place-region"
                    type="small"
                    themeColor="textSecondary"
                    style={[styles.region, { backgroundColor: theme.backgroundSelected }]}>
                    {t.form.region}
                  </ThemedText>
                )}
              </View>
              {detail !== '' && (
                <ThemedText type="small" themeColor="textSecondary">
                  {detail}
                </ThemedText>
              )}
            </View>
          </Pressable>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  message: { padding: Spacing.three },
  list: { paddingHorizontal: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: Spacing.two },
  pressed: { opacity: 0.6 },
  texts: { flex: 1 },
  // Sigmayan "Bolge" isareti alt satira gecer.
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.two },
  title: { flexShrink: 1 },
  region: { borderRadius: 8, overflow: 'hidden', paddingHorizontal: 6 },
});
