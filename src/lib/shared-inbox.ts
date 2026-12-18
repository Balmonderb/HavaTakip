/**
 * Paylasilan metin ekranlar arasinda burada bekler. Rota parametresi olarak gecirilince
 * Expo Router onu bir kez daha cozuyordu: linkteki "+" bosluga donup link ortadan kesiliyor,
 * ara duraklar ve varis kayboluyordu.
 */
let pending: string | null = null;

export function putShared(text: string) {
  pending = text;
}

/** Bekleyen metni bir kez verir; ayni paylasim iki kez islenmez. */
export function takeShared(): string | null {
  const text = pending;
  pending = null;
  return text;
}
