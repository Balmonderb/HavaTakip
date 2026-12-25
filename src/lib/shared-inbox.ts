/**
 * Paylasilan metin ekranlar arasinda burada bekler. Rota parametresi olarak gecirilince
 * Expo Router onu bir kez daha cozuyordu: linkteki "+" bosluga donup link ortadan kesiliyor,
 * ara duraklar ve varis kayboluyordu.
 */
let pending: string | null = null;

/**
 * null: paylasim okunamadi, form hata gosterir. Bos ya da yalnizca bosluk: yok sayilir (Android
 * etkinligi yeniden baslatinca ayni paylasimi metinsiz bir kez daha verebiliyor).
 */
export function putShared(text: string | null) {
  if (text === null) pending = '';
  else pending = text.trim() ? text : null;
}

/** Bekleyen metni bir kez verir; ayni paylasim iki kez islenmez. */
export function takeShared(): string | null {
  const text = pending;
  pending = null;
  return text;
}
