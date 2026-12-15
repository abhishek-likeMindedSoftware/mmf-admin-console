import { useCallback, useSyncExternalStore } from 'react';

// Missing in some test environments (jsdom), so it is treated as optional.
const mediaQueryList = (query: string): MediaQueryList | undefined =>
  (window.matchMedia as typeof window.matchMedia | undefined)?.(query);

/** Whether a CSS media query matches now, updated when it changes. `fallback` is used where matchMedia is missing. */
export function useMediaQuery(query: string, fallback = false): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = mediaQueryList(query);
      list?.addEventListener('change', onChange);
      return () => list?.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => mediaQueryList(query)?.matches ?? fallback,
    () => fallback,
  );
}
