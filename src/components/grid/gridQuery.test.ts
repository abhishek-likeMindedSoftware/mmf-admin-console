import {
  emptyGridState,
  filterFromParam,
  filterToParam,
  fromSearchParams,
  joinValues,
  splitValues,
  toSearchParams,
} from './gridQuery';

describe('grid query', () => {
  it('escapes | and \\ inside in values and reads them back', () => {
    const values = ['A|B', 'C\\D', 'plain'];
    expect(joinValues(values)).toBe('A\\|B|C\\\\D|plain');
    expect(splitValues(joinValues(values))).toEqual(values);
  });

  it('keeps everything after the second colon as the value', () => {
    const filter = { field: 'claimNumber', op: 'eq' as const, values: ['MMF:27:1'] };
    expect(filterToParam(filter)).toBe('claimNumber:eq:MMF:27:1');
    expect(filterFromParam('claimNumber:eq:MMF:27:1')).toEqual(filter);
    expect(filterFromParam('linkStatus:isnull:')).toEqual({ field: 'linkStatus', op: 'isnull', values: [] });
  });

  it('drops unknown operators and malformed filters', () => {
    expect(filterFromParam('district:like:Law')).toBeNull();
    expect(filterFromParam('district')).toBeNull();
  });

  it('round-trips the whole state through the URL', () => {
    const state = emptyGridState({
      page: 3,
      pageSize: 100,
      sort: [
        { field: 'district', desc: false },
        { field: 'lastName', desc: true },
      ],
      q: 'santos',
      filters: [
        { field: 'linkStatus', op: 'in', values: ['Locked', 'NotLinked'] },
        { field: 'lastActivityAt', op: 'gte', values: ['2026-12-01'] },
      ],
      groupBy: 'district',
    });
    const params = toSearchParams(state);
    expect(params.get('sort')).toBe('district:asc,lastName:desc');
    expect(params.getAll('filter')).toEqual(['linkStatus:in:Locked|NotLinked', 'lastActivityAt:gte:2026-12-01']);
    expect(fromSearchParams(params, emptyGridState())).toEqual(state);
  });

  it('falls back to the defaults for a bad page size', () => {
    const state = fromSearchParams(new URLSearchParams('pageSize=7&page=-2'), emptyGridState());
    expect(state.pageSize).toBe(50);
    expect(state.page).toBe(1);
  });
});
