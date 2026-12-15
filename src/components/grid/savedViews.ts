import { readPreference, writePreference } from '@mmf/shared';
import type { GridState } from './gridQuery';
import type { GridView } from './types';

// "My views" are a preference on this browser (DHE_CONSOLE_PLAN.md section 8.1): only the query, never data.
const storageKey = (userId: string, grid: string) => `mmf-console-views:${userId}:${grid}`;

export function loadViews(userId: string, grid: string): GridView[] {
  const saved = readPreference<unknown>(storageKey(userId, grid), []);
  return Array.isArray(saved)
    ? (saved as GridView[]).filter((view) => typeof view.key === 'string' && typeof view.label === 'string')
    : [];
}

export const storeViews = (userId: string, grid: string, views: GridView[]) =>
  writePreference(storageKey(userId, grid), views);

/** A view's query without paging, to tell which view the grid is showing. */
export const viewSignature = (state: Pick<GridState, 'sort' | 'q' | 'filters' | 'groupBy'>) =>
  JSON.stringify([state.sort, state.q.trim(), state.filters, state.groupBy]);
