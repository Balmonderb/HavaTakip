import { useRouter } from 'expo-router';
import { clearSharedPayloads, getSharedPayloads } from 'expo-sharing';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { putShared } from '@/lib/shared-inbox';

/** Paylasilan metni alip form ekranina aktarir; kendi arayuzu yoktur. */
export default function HandleShare() {
  const router = useRouter();

  useEffect(() => {
    let shared: string | null = null;
    try {
      shared = getSharedPayloads()
        .map((payload) => payload.value ?? '')
        .join('\n');
      clearSharedPayloads();
    } catch (error) {
      console.warn('Paylaşım okunamadı:', error);
    }
    // Metin parametre olarak gecmez (bkz. shared-inbox); sharedAt, ayni link ikinci kez
    // paylasildiginda da yeniden islenmesini saglar.
    putShared(shared);
    router.dismissTo({ pathname: '/', params: { sharedAt: String(Date.now()) } });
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
