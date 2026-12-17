import type { AttentionItemDto, AttentionKey } from '@mmf/shared';
import { useMemo } from 'react';
import { ATTENTION_POLL_SECONDS, useAttentionQuery } from '@/api/attentionApi';

export interface Attention {
  items: AttentionItemDto[];
  /** What waits, by menu item; a key with nothing waiting is missing. */
  counts: Partial<Record<AttentionKey, number>>;
  /** Everything that waits, for the bell. */
  total: number;
}

const NONE: AttentionItemDto[] = [];

/**
 * What needs attention, for the side menu badges and the bell. One cached request serves both; it is asked again every
 * minute and whenever a mutation that clears a badge runs. A failed request shows no badges rather than an error.
 */
export function useAttention(): Attention {
  const { data } = useAttentionQuery(undefined, { pollingInterval: ATTENTION_POLL_SECONDS * 1000 });
  const items = data?.items ?? NONE;

  return useMemo(
    () => ({
      items,
      counts: Object.fromEntries(items.map((item) => [item.key, item.count])),
      total: items.reduce((sum, item) => sum + item.count, 0),
    }),
    [items],
  );
}
