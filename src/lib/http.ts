import type { ErrorKey, Strings } from './strings.ts';

/** Kullaniciya gosterilebilecek hata; metni secili dile gore `errorMessage` uretir. */
export class UserError extends Error {
  key: ErrorKey;
  constructor(key: ErrorKey) {
    super(key);
    this.key = key;
  }
}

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
    throw new UserError('network');
  } finally {
    clearTimeout(timer);
    init.signal?.removeEventListener('abort', abort);
  }
}

export function errorMessage(error: unknown, t: Strings): string {
  return t.errors[error instanceof UserError ? error.key : 'unexpected'];
}
