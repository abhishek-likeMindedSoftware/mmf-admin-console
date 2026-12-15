import { filterFromParam } from '@/components/grid';
import { chipLinks, findAction, resolveSchema, workItemTypeLabel, workQueueViews } from './workQueue';

const filtersOf = (href: string) =>
  new URLSearchParams(href.split('?')[1]).getAll('filter').map((param) => filterFromParam(param));

describe('work queue views and links', () => {
  it('offers My items only when the user is known', () => {
    expect(workQueueViews(null).map((view) => view.key)).toEqual(['open', 'overdue', 'unassigned', 'resolved']);
    expect(workQueueViews('u1').map((view) => view.key)).toEqual(['open', 'mine', 'overdue', 'unassigned', 'resolved']);
  });

  it('filters the cards the same way the counts are made', () => {
    expect(filtersOf(chipLinks.open())).toEqual([{ field: 'status', op: 'in', values: ['New', 'InProgress'] }]);
    expect(filtersOf(chipLinks.mine('u1'))).toContainEqual({ field: 'assignedTo.userId', op: 'in', values: ['u1'] });
    expect(filtersOf(chipLinks.overdue())).toEqual([{ field: 'isOverdue', op: 'in', values: ['true'] }]);
    expect(filtersOf(chipLinks.type('LockedAccount'))).toContainEqual({
      field: 'type',
      op: 'in',
      values: ['LockedAccount'],
    });
  });

  it('labels known types and passes new ones through', () => {
    expect(workItemTypeLabel('OfferFileError')).toBe('Offer file error');
    expect(workItemTypeLabel('SomethingNew')).toBe('SomethingNew');
  });

  it('finds an action the API sent, and nothing for one it did not', () => {
    const actions = [{ action: 'Resolve', allowed: false, reason: 'The item is resolved.' }];
    expect(findAction(actions, 'Resolve')?.reason).toBe('The item is resolved.');
    expect(findAction(actions, 'Unlock')).toBeUndefined();
  });

  it('needs a resolution note of 10 to 1000 characters', () => {
    expect(resolveSchema.safeParse({ note: 'too short' }).success).toBe(false);
    expect(resolveSchema.safeParse({ note: 'Unlocked after a phone check.' }).success).toBe(true);
    expect(resolveSchema.safeParse({ note: 'a'.repeat(1001) }).success).toBe(false);
  });
});
