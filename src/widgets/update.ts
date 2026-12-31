import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import type { widgetTimeline } from '@/lib/widget-data';

/** Widget modulu Expo Go'da yoktur; yuklenmesi bile hata verir, bu yuzden import gecikmelidir. */
function loadTripWidget() {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return (require('./trip-widget') as typeof import('./trip-widget.ios')).default;
}

/** Ana ekran widget'ini son planlanan yolculukla gunceller. */
export function updateTripWidget(timeline: ReturnType<typeof widgetTimeline>) {
  try {
    const widget = loadTripWidget();
    if (Platform.OS === 'ios') widget?.updateTimeline(timeline);
    else widget?.updateSnapshot(timeline[0].props); // Android zaman cizelgesini desteklemez.
  } catch (error) {
    console.warn('Widget güncellenemedi:', error);
  }
}

/**
 * Widget'i tuttugu veriyle yeniden cizdirir. Yeni gorunumu modulun yuklenmesi kaydeder. Yolculuk
 * yazmaz; bos ya da temizlenmis widget bos kalir.
 */
export function refreshTripWidget() {
  try {
    loadTripWidget()?.reload();
  } catch (error) {
    console.warn('Widget yenilenemedi:', error);
  }
}
