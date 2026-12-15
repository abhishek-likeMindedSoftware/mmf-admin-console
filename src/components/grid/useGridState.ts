import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { DEFAULT_PAGE_SIZE, emptyGridState, fromSearchParams, type GridState, toSearchParams } from './gridQuery';

/**
 * The grid state, kept in the page URL so a filtered view can be bookmarked, shared and restored with Back. A second
 * grid on the same page passes `syncUrl: false` and keeps its state locally.
 */
export function useGridState(defaults: Partial<GridState>, syncUrl: boolean): [GridState, (next: GridState) => void] {
  const base = useMemo(() => emptyGridState(defaults), [defaults]);
  const [params, setParams] = useSearchParams();
  const [local, setLocal] = useState(base);

  const fromUrl = useMemo(() => fromSearchParams(params, base), [params, base]);

  const setUrl = useCallback(
    (next: GridState) => {
      const query = toSearchParams(next);
      if (next.page === 1) query.delete('page');
      if (next.pageSize === (base.pageSize || DEFAULT_PAGE_SIZE)) query.delete('pageSize');
      setParams(query, { replace: true });
    },
    [base.pageSize, setParams],
  );

  return syncUrl ? [fromUrl, setUrl] : [local, setLocal];
}
