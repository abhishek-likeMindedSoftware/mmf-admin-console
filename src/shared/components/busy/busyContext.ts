import { createContext, useContext, useEffect, useId } from 'react';

export interface BusyApi {
  /** Marks work in progress under an id; the label is what screen readers hear. */
  hold: (id: string, label: string | undefined) => void;
  release: (id: string) => void;
}

export const BusyContext = createContext<BusyApi | null>(null);

/**
 * Shows the app's one loader while `active` is true. Outside a BusyProvider (a component test) it does nothing, so
 * components that use it render without one.
 */
export function useBusyIndicator(active: boolean, label?: string): void {
  const api = useContext(BusyContext);
  const id = useId();

  useEffect(() => {
    if (!api || !active) return undefined;
    api.hold(id, label);
    return () => api.release(id);
  }, [api, active, id, label]);
}
