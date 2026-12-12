/** Paylas menusunden gelen acilislari paylasim ekranina yonlendirir. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    return new URL(path).hostname === 'expo-sharing' ? '/handle-share' : path;
  } catch {
    return path;
  }
}
