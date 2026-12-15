import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import { addRecent, parseRecent, type RecentTrip } from '@/lib/history';

const STORAGE_KEY = 'recent-trips';

/** Son 3 arama; telefonda saklanir. */
export function useRecentTrips() {
  const [recent, setRecent] = useState<RecentTrip[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((json) => setRecent(parseRecent(json)))
      .catch((error) => console.warn('Son aramalar okunamadı:', error));
  }, []);

  function remember(trip: RecentTrip) {
    const next = addRecent(recent, trip);
    setRecent(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch((error) =>
      console.warn('Son aramalar kaydedilemedi:', error)
    );
  }

  return { recent, remember };
}
