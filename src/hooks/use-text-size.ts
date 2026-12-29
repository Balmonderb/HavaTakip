import { createContext, use, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

/** Telefonun yazi boyutu ayari her uygulandiginda bir artar; web'de hep 0. */
export const TextSizeContext = createContext(0);

/** Yaziya `key` olarak verilir: ayar degisince yazi yeniden kurulup yeni boyutta olculur. */
export const useTextSizeKey = () => use(TextSizeContext);

/**
 * Gorunmez olcum yazisinin boyutunu izler. `useWindowDimensions().fontScale` kullanilmaz:
 * Android'de React Native onu yalnizca uygulama one gelince ve bazen yeni boyut uygulanmadan once
 * bildiriyor.
 */
export function useTextSizeProbe() {
  const [probe, setProbe] = useState<{ size: string | null; revision: number }>({ size: null, revision: 0 });

  function onLayout({ nativeEvent }: Pick<LayoutChangeEvent, 'nativeEvent'>) {
    const { width, height } = nativeEvent.layout;
    const size = `${width}x${height}`;
    setProbe((last) => {
      if (last.size === size) return last;
      // Ilk olcum bir degisiklik degildir; acilista yazilar bosuna yeniden kurulmaz.
      return { size, revision: last.size === null ? last.revision : last.revision + 1 };
    });
  }

  return { revision: probe.revision, onLayout };
}
