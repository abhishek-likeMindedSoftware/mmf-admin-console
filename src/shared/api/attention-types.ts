// What waits on the console caller (DHE_CONSOLE_PLAN.md section 8.3 "Lookups and overview", AttentionDto). Hand-written to match the API.

/** The `key` values the API sends; the side menu puts the badge on the item with the same key. */
export type AttentionKey = 'workQueue' | 'corrections' | 'messages' | 'deliveries' | 'documentRequests';

/**
 * One thing that needs attention. `count` is students for messages, deliveries and documents (one student with three
 * messages is one) and work items for the work queue and corrections. `route` is a console path with DataGrid filters.
 */
export interface AttentionItemDto {
  key: AttentionKey;
  count: number;
  message: string;
  route: string;
}

/** `GET /console/attention`: only the things with a count above zero, in the order the bell shows them. */
export interface AttentionDto {
  items: AttentionItemDto[];
}
