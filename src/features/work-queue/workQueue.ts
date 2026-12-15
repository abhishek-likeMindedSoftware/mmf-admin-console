import type { ActionStateDto, WorkItemType } from '@mmf/shared';
import { z } from 'zod';
import { paths } from '@/app/paths';
import { emptyGridState, type GridFilter, type GridState, type GridView, toSearchParams } from '@/components/grid';

export const OPEN_FILTER: GridFilter = { field: 'status', op: 'in', values: ['New', 'InProgress'] };

/** The Work Queue opens on the open items, soonest due first (the API's default order). */
export const WORK_QUEUE_DEFAULT: Partial<GridState> = { filters: [OPEN_FILTER] };

export const WORK_ITEM_TYPE_LABELS: Record<WorkItemType, string> = {
  UnmatchedStudent: 'Unmatched student',
  LockedAccount: 'Locked account',
  OfferFileError: 'Offer file error',
  DeliveryFailure: 'Delivery failure',
  ProfileCorrection: 'Profile correction',
  StudentQuestion: 'Student question',
};

/** The label for a type value from the API (a grid value), or the value itself when it is new to the console. */
export const workItemTypeLabel = (value: string) =>
  Object.hasOwn(WORK_ITEM_TYPE_LABELS, value) ? WORK_ITEM_TYPE_LABELS[value as WorkItemType] : value;

const mine = (userId: string): GridFilter => ({ field: 'assignedTo.userId', op: 'in', values: [userId] });
const overdue: GridFilter = { field: 'isOverdue', op: 'in', values: ['true'] };
const ofType = (type: WorkItemType): GridFilter => ({ field: 'type', op: 'in', values: [type] });

/** The system views: Open, My items, Overdue, Unassigned and Resolved. */
export function workQueueViews(userId: string | null): GridView[] {
  const views: GridView[] = [{ key: 'open', label: 'Open', state: { filters: [OPEN_FILTER] } }];
  if (userId) views.push({ key: 'mine', label: 'My items', state: { filters: [OPEN_FILTER, mine(userId)] } });
  views.push(
    { key: 'overdue', label: 'Overdue', state: { filters: [overdue] } },
    {
      key: 'unassigned',
      label: 'Unassigned',
      state: { filters: [OPEN_FILTER, { field: 'assignedTo.userId', op: 'isnull', values: [] }] },
    },
    { key: 'resolved', label: 'Resolved', state: { filters: [{ field: 'status', op: 'in', values: ['Resolved'] }] } },
  );
  return views;
}

const href = (filters: GridFilter[]) => `${paths.workQueue}?${toSearchParams(emptyGridState({ filters })).toString()}`;

/** Links behind the count cards: the grid filtered the same way the count was made. */
export const chipLinks = {
  open: () => href([OPEN_FILTER]),
  mine: (userId: string) => href([OPEN_FILTER, mine(userId)]),
  overdue: () => href([overdue]),
  type: (type: WorkItemType) => href([OPEN_FILTER, ofType(type)]),
};

/** The API's action state by name; missing means the action does not apply to this item. */
export const findAction = (actions: ActionStateDto[], name: string) => actions.find((item) => item.action === name);

/** The API's ResolveWorkItemRequest: a note of 10 to 1000 characters. */
export const NOTE_MIN = 10;
export const NOTE_MAX = 1000;
const noteMessage = `Enter a note of ${String(NOTE_MIN)} to ${String(NOTE_MAX)} characters.`;
export const resolveSchema = z.object({ note: z.string().trim().min(NOTE_MIN, noteMessage).max(NOTE_MAX, noteMessage) });
export type ResolveForm = z.infer<typeof resolveSchema>;
