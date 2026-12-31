import { useRecentTrips } from '@/hooks/use-recent-trips';
import { clearWidgetTrip } from '@/hooks/use-widget-trip';

/** Widget'i ve son aramalari silen fonksiyon; ikisinden biri bile silinemezse `false` doner. */
export function useClearHistory(): () => Promise<boolean> {
  const { clear } = useRecentTrips();
  return async () => {
    // Ikisi de hata firlatmaz; ilki basarisiz olsa da ikincisi calisir. Once widget: tersi olsaydi
    // liste kalkinca "widget icin saklaniyor" satiri bir an gorunurdu.
    const widgetCleared = await clearWidgetTrip();
    const listCleared = await clear();
    return widgetCleared && listCleared;
  };
}
