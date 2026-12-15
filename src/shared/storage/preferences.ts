/**
 * Per-browser UI preferences (the navigation rail state, saved grid views). Never data, never tokens. Reads and writes
 * fail quietly when storage is blocked or full, since a preference is never essential.
 */
export function readPreference<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writePreference(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage blocked or full: the preference simply does not persist.
  }
}
