import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { refreshTripWidget } from '@/widgets/update';

/**
 * Ana ekrandaki widget'i uygulama acilinca ve acik/koyu tema degisince yeniden cizdirir.
 * Android'de widget temayi kendisi izlemez; uygulama one gelince de cizdirilir.
 */
export function useWidgetRefresh() {
  const scheme = useColorScheme();

  useEffect(() => {
    refreshTripWidget();
  }, [scheme]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshTripWidget();
    });
    return () => subscription.remove();
  }, []);
}
