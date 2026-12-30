/**
 * Uygulamanin renkleri. Burada baska modul yuklenmez ki testler degerleri okuyabilsin. Yeni bir
 * renk tests/colors.test.ts icindeki kontrast listelerine de eklenmeli.
 */
export const Colors = {
  light: {
    text: '#33204F',
    textSecondary: '#6B5A78',
    background: '#FCF4EF',
    /** Kartlar, harita etiketleri ve widget zemini. */
    backgroundElement: '#FFFFFF',
    /** Secili satir, yuvarlak dugme, secilmemis secenek. */
    backgroundSelected: '#F4E3E0',
    /** Yalnizca sus olan ayirma cizgisi. */
    line: '#EFE0DC',
    /** Yazi alanlarinin kenarligi. */
    field: '#8D7C99',
    accent: '#7A2F86',
    onAccent: '#FFFFFF',
    /** Yalnizca acik lamba ve varis noktasi; uyari anlaminda kullanilmaz. */
    highlight: '#FFB84A',
    onHighlight: '#33204F',
    lamp: '#FFF3D1',
    lampIcon: '#7A4B00',
    error: '#C62828',
    errorSoft: '#FCE4E4',
    good: '#1F7A4A',
    caution: '#A34A06',
    danger: '#C62828',
    unknown: '#6B5A78',
  },
  dark: {
    text: '#FFFFFF',
    textSecondary: '#B9AFC4',
    background: '#1C1226',
    backgroundElement: '#2B1D38',
    backgroundSelected: '#3A2B49',
    line: '#43334F',
    field: '#8F819C',
    accent: '#E3A6EC',
    onAccent: '#2A1233',
    highlight: '#FFB84A',
    onHighlight: '#33204F',
    lamp: '#3A3120',
    lampIcon: '#FFCF70',
    error: '#FF8A80',
    errorSoft: '#4A2230',
    good: '#6FCF97',
    caution: '#FF9F5A',
    danger: '#FF8A80',
    unknown: '#B9AFC4',
  },
} as const;

/** Acilis ekraninin zemini; app.json'daki expo-splash-screen renkleriyle ayni olmali. */
export const SplashColors = { light: '#7A2F86', dark: '#1C1226' } as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
