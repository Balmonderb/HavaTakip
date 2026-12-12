/** Kullaniciya dogrudan gosterilebilecek hata. */
export class UserError extends Error {}

const TIMEOUT_MS = 20000;

export async function request(url: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, TIMEOUT_MS);
  if (init.signal?.aborted) abort();
  init.signal?.addEventListener('abort', abort);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new UserError('Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.');
  } finally {
    clearTimeout(timer);
    init.signal?.removeEventListener('abort', abort);
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof UserError ? error.message : 'Beklenmeyen bir hata oluştu. Tekrar deneyin.';
}
