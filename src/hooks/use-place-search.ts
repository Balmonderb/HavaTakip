import { useEffect, useState } from 'react';

import { searchPlaces, type PlaceField, type PlaceResult } from '@/lib/places';
import type { Language } from '@/lib/strings';

export type PlaceSearch =
  /** Aranacak bir sey yok: alan bos, metin kisa ya da yer secilmis. */
  | { status: 'idle' }
  | { status: 'searching' }
  | { status: 'ready'; places: PlaceResult[] }
  | { status: 'failed'; error: unknown };

type Results = { query: string; places: PlaceResult[]; error?: unknown };

const DEBOUNCE_MS = 400;
const MIN_QUERY_LENGTH = 3;

/** Alana yazilan metni, yazma durunca arar. Eski metnin sonucu yeni metin icin gosterilmez. */
export function usePlaceSearch(field: PlaceField, language: Language): PlaceSearch {
  const [results, setResults] = useState<Results | null>(null);
  const query = field.place ? '' : field.text.trim();
  const searching = query.length >= MIN_QUERY_LENGTH;

  useEffect(() => {
    if (!searching) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const places = await searchPlaces(query, language, controller.signal);
        if (!controller.signal.aborted) setResults({ query, places });
      } catch (error) {
        if (!controller.signal.aborted) setResults({ query, places: [], error });
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, searching, language]);

  if (!searching) return { status: 'idle' };
  if (results?.query !== query) return { status: 'searching' };
  if (results.error) return { status: 'failed', error: results.error };
  return { status: 'ready', places: results.places };
}
