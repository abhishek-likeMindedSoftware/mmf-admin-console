import { type ReactNode, useCallback, useMemo, useState } from 'react';
import { BusyOverlay } from './BusyOverlay';
import { type BusyApi, BusyContext } from './busyContext';

export interface BusyProviderProps {
  /** Work the app tracks itself, such as API calls in flight. */
  busy?: boolean;
  /** The app's brand lockup, shown above the spinner. */
  brand?: ReactNode;
  /** Announced when no holder gives its own label. */
  label?: string;
  children: ReactNode;
}

/**
 * The app's one loader. It shows the BusyOverlay while `busy` is true or while any component holds it through
 * `useBusyIndicator` (or renders `BusyIndicator`), and announces the latest holder's label.
 */
export function BusyProvider({ busy = false, brand, label = 'Loading, please wait', children }: BusyProviderProps) {
  const [holders, setHolders] = useState<ReadonlyMap<string, string | undefined>>(new Map());

  const hold = useCallback((id: string, holderLabel: string | undefined) => {
    setHolders((current) => new Map(current).set(id, holderLabel));
  }, []);

  const release = useCallback((id: string) => {
    setHolders((current) => {
      if (!current.has(id)) return current;
      const next = new Map(current);
      next.delete(id);
      return next;
    });
  }, []);

  const api = useMemo<BusyApi>(() => ({ hold, release }), [hold, release]);
  const latestLabel = [...holders.values()].reverse().find((value) => value !== undefined);

  return (
    <BusyContext.Provider value={api}>
      {children}
      <BusyOverlay active={busy || holders.size > 0} brand={brand} label={latestLabel ?? label} />
    </BusyContext.Provider>
  );
}
