import Constants from 'expo-constants';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { FloatingButtonSize, Shadow, Spacing } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';
import { useModalStatusBar } from '@/hooks/use-modal-status-bar';
import { useTextSizeKey } from '@/hooks/use-text-size';
import { useTheme } from '@/hooks/use-theme';
import { FEEDBACK_FORM, sendFeedback, type FeedbackType } from '@/lib/feedback';

type Status = 'idle' | 'sending' | 'sent' | 'failed' | 'empty' | 'notConfigured';

/** Sag alt kosedeki balon: oneri ya da hata bildirimi, Google Formuna arka planda gider. */
export function FeedbackButton() {
  const theme = useTheme();
  const onShow = useModalStatusBar();
  const insets = useSafeAreaInsets();
  const { scale } = useWindowDimensions();
  const textSizeKey = useTextSizeKey();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<FeedbackType>('suggestion');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<Status>('idle');

  function close() {
    setOpen(false);
    if (status === 'sent') {
      setMessage('');
      setType('suggestion');
    }
    setStatus('idle');
  }

  async function send() {
    if (!message.trim()) return setStatus('empty');
    if (!FEEDBACK_FORM) return setStatus('notConfigured');
    setStatus('sending');
    try {
      await sendFeedback(FEEDBACK_FORM, {
        message: message.trim(),
        type,
        version: `${Constants.expoConfig?.version ?? '?'} (${Platform.OS} ${Platform.Version})`,
        date: new Date().toISOString(),
      });
      setStatus('sent');
    } catch (error) {
      console.warn('Geri bildirim gönderilemedi:', error);
      setStatus('failed');
    }
  }

  const note = status === 'sent' || status === 'failed' || status === 'empty' || status === 'notConfigured'
    ? t.feedback[status]
    : null;

  return (
    <>
      <Pressable
        accessibilityLabel={t.feedback.open}
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.balloon,
          {
            bottom: insets.bottom + Spacing.three,
            backgroundColor: theme.backgroundElement,
            borderColor: theme.line,
          },
          pressed && styles.pressed,
        ]}>
        <Icon name="chat" color="accent" size={26} />
      </Pressable>

      <Modal
        // Android: ekran boyutu ayari degisince acik pencere eski genislikte kalir, yeniden kurulur.
        key={Platform.OS === 'android' ? scale : undefined}
        visible={open}
        onShow={onShow}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={close}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[
            styles.sheet,
            { backgroundColor: theme.background },
            // pageSheet yalnizca iOS'ta vardir; Android'de pencere sistem cubuklarinin altina uzanir.
            Platform.OS === 'android' && { paddingTop: insets.top },
          ]}>
          {/* Buyuk yazida icerik pencereye sigmaz; kaydirilmazsa Gonder dugmesine ulasilamaz. */}
          <ScrollView
            alwaysBounceVertical={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.three }]}>
            <View style={styles.titleRow}>
              <ThemedText accessibilityRole="header" style={styles.title}>
                {t.feedback.title}
              </ThemedText>
              <Pressable accessibilityRole="button" onPress={close} style={styles.close}>
                <ThemedText themeColor="accent">{t.feedback.close}</ThemedText>
              </Pressable>
            </View>

            <View accessibilityRole="radiogroup" style={styles.types}>
              {(['suggestion', 'bug'] as const).map((option) => (
                <Pressable
                  key={option}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: option === type }}
                  onPress={() => setType(option)}
                  style={[
                    styles.type,
                    { backgroundColor: option === type ? theme.accent : theme.backgroundSelected },
                  ]}>
                  <ThemedText type="small" themeColor={option === type ? 'onAccent' : 'text'} style={styles.typeText}>
                    {t.feedback[option]}
                  </ThemedText>
                </Pressable>
              ))}
            </View>

            <TextInput
              // Yazi boyutu ayari degisince ThemedText gibi yeniden kurulur; yazilan mesaj durur.
              key={textSizeKey}
              accessibilityLabel={t.feedback.title}
              editable={status !== 'sending' && status !== 'sent'}
              multiline
              onChangeText={(text) => {
                setMessage(text);
                if (status === 'empty' || status === 'failed') setStatus('idle');
              }}
              placeholder={t.feedback.placeholder}
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.input,
                { color: theme.text, backgroundColor: theme.backgroundElement, borderColor: theme.field },
              ]}
              textAlignVertical="top"
              value={message}
            />

            {note && (
              <ThemedText
                accessibilityRole={status === 'sent' ? undefined : 'alert'}
                type="small"
                themeColor={status === 'sent' ? 'text' : 'error'}>
                {note}
              </ThemedText>
            )}
            {status === 'sent' ? (
              <Button title={t.feedback.close} onPress={close} secondary />
            ) : (
              <Button title={t.feedback.send} onPress={send} busy={status === 'sending'} />
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  balloon: {
    position: 'absolute',
    right: Spacing.three,
    width: FloatingButtonSize,
    height: FloatingButtonSize,
    borderRadius: FloatingButtonSize / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    ...Shadow.floating,
  },
  pressed: { opacity: 0.8 },
  sheet: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.three },
  // Buyuk yazida sigmayan oge alt satira gecer: Kapat basligin, Hata Oneri'nin altina.
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end' },
  title: { flexGrow: 1, flexShrink: 1, fontSize: 24, lineHeight: 32, fontWeight: 700 },
  close: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.two },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  type: {
    flexGrow: 1,
    minWidth: '45%',
    maxWidth: '100%',
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: 23,
  },
  typeText: { textAlign: 'center' },
  input: { minHeight: 180, borderRadius: 16, borderWidth: 1, padding: 14, fontSize: 16 },
});
