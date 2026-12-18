import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import type { widgetTimeline } from '@/lib/widget-data';

/** Ana ekran widget'ini son planlanan yolculukla gunceller. */
export function updateTripWidget(timeline: ReturnType<typeof widgetTimeline>) {
  // Widget modulu Expo Go'da yoktur; yuklenmesi bile hata verir, bu yuzden import gecikmelidir.
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const widget = (require('./trip-widget') as typeof import('./trip-widget.ios')).default;
    if (Platform.OS === 'ios') widget.updateTimeline(timeline);
    else widget.updateSnapshot(timeline[0].props); // Android zaman cizelgesini desteklemez.
  } catch (error) {
    console.warn('Widget güncellenemedi:', error);
  }
}
