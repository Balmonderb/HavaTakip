import { useRouter } from 'expo-router';
import { clearSharedPayloads, getSharedPayloads } from 'expo-sharing';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

/** Paylasilan metni alip form ekranina aktarir; kendi arayuzu yoktur. */
export default function HandleShare() {
  const router = useRouter();

  useEffect(() => {
    let shared = '';
    try {
      shared = getSharedPayloads()
        .map((payload) => payload.value ?? '')
        .join('\n');
      clearSharedPayloads();
    } catch (error) {
      console.warn('Paylaşım okunamadı:', error);
    }
    // sharedAt, ayni link ikinci kez paylasildiginda da yeniden islenmesini saglar.
    router.dismissTo({ pathname: '/', params: { shared, sharedAt: String(Date.now()) } });
  }, [router]);

  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
