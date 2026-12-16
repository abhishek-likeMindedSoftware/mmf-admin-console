import { filterToParam } from '@/components/grid/gridQuery';
import { AUDIT_VIEWS, AUTH_ACTIONS, EXPORT_ACTION, actionName } from './auditLog';

describe('Audit Log', () => {
  it('reads an action by its last part', () => {
    expect(actionName('Staff.Unlock')).toBe('Unlock');
    expect(actionName('Grid.Exported')).toBe('Exported');
    expect(actionName('Imported')).toBe('Imported');
    expect(actionName('Student.')).toBe('Student.');
  });

  it('has views for staff changes, reasons, sign-ins and exports', () => {
    const byKey = new Map(AUDIT_VIEWS.map((view) => [view.key, view.state.filters ?? []]));
    expect(byKey.get('all')).toEqual([]);
    expect(byKey.get('staff')).toEqual([{ field: 'actorType', op: 'in', values: ['Staff'] }]);
    expect(byKey.get('auth')?.[0]?.values).toEqual([...AUTH_ACTIONS]);
    expect(byKey.get('exports')?.[0]?.values).toEqual([EXPORT_ACTION]);
    expect((byKey.get('reasons') ?? []).map(filterToParam)).toEqual(['reason:notnull:']);
  });
});
