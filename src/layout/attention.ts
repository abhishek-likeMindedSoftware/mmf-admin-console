import type { AttentionKey } from '@mmf/shared';

/** A badge shows this many at most, then "99+". */
export const MAX_BADGE = 99;

/** The Bootstrap Icons class shown beside each kind of notification in the bell (the same icons as the menu items). */
export const attentionIcons: Record<AttentionKey, string> = {
  workQueue: 'bi-inbox',
  corrections: 'bi-pencil-square',
  messages: 'bi-chat-dots',
  deliveries: 'bi-send',
  documentRequests: 'bi-file-earmark-arrow-up',
};
