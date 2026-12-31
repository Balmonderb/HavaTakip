import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { AccessibilityInfo, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { errorMessage, UserError } from '@/lib/http';
import { privacyPolicyUrl } from '@/lib/privacy';

/** Gizlilik politikasini telefonda uygulamanin ustunde, web'de yeni sekmede acar. */
export function PrivacyLink() {
  const { language, t } = useLanguage();
  const [failed, setFailed] = useState(false);

  async function open() {
    setFailed(false);
    const url = privacyPolicyUrl(language);
    try {
      // expo-web-browser web'de sekme yerine kucuk bir pencere acar.
      if (Platform.OS === 'web') await Linking.openURL(url);
      else await WebBrowser.openBrowserAsync(url);
    } catch (error) {
      // Android'de tarayici yoksa buraya duser. Internet yoksa hatayi tarayici kendisi gosterir.
      console.warn('Gizlilik politikası açılamadı:', error);
      setFailed(true);
      // Android'de canli bolge okur; iOS'ta (VoiceOver) ayrica duyurulur.
      if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(t.errors.openPage);
    }
  }

  return (
    <View>
      {/* Baglantinin ustunde: altta olsaydi yuzen balonlar ortebilirdi. `collapsable` olmazsa Android bu
          View'i hic olusturmaz ve TalkBack hatayi okumaz. */}
      {failed && (
        <View collapsable={false} accessibilityLiveRegion="polite">
          <ThemedText
            testID="privacy-link-error"
            accessibilityRole="alert"
            type="small"
            themeColor="error"
            style={styles.text}>
            {errorMessage(new UserError('openPage'), t)}
          </ThemedText>
        </View>
      )}
      <Pressable
        testID="privacy-link"
        accessibilityRole="link"
        onPress={open}
        style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
        <ThemedText type="small" themeColor="accent" style={styles.text}>
          {t.privacy.policy}
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingVertical: Spacing.two },
  pressed: { opacity: 0.6 },
  text: { textAlign: 'center' },
});
