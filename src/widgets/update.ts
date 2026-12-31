import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import { EMPTY_WIDGET, type widgetTimeline } from '@/lib/widget-data';

// Bu dosyayi yalnizca `use-widget-trip` cagirir; widget'ta yolculuk olup olmadigini o takip eder.

/** Widget modulu Expo Go'da yoktur; yuklenmesi bile hata verir, bu yuzden import gecikmelidir. */
const hasWidget = () => Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
const loadWidget = () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  (require('./trip-widget') as typeof import('./trip-widget.ios')).default;

/** Ana ekran widget'ini son planlanan yolculukla gunceller; yalnizca gercekten yazdiysa `true` doner. */
export function updateTripWidget(timeline: ReturnType<typeof widgetTimeline>): boolean {
  if (!hasWidget()) return false;
  try {
    const widget = loadWidget();
    if (Platform.OS === 'ios') widget.updateTimeline(timeline);
    else widget.updateSnapshot(timeline[0].props); // Android zaman cizelgesini desteklemez.
    return true;
  } catch (error) {
    console.warn('Widget güncellenemedi:', error);
    return false;
  }
}

/** Widget'i bos durumuna getirir; yalnizca hata olursa `false` doner (Expo Go'da silinecek bir sey yoktur). */
export function clearTripWidget(): boolean {
  if (!hasWidget()) return true;
  try {
    loadWidget().updateSnapshot(EMPTY_WIDGET); // iOS'ta tek kayitli zaman cizelgesi olur.
    return true;
  } catch (error) {
    console.warn('Widget boşaltılamadı:', error);
    return false;
  }
}
