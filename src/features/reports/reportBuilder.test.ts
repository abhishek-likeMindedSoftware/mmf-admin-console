import type { DatasetDto } from '@mmf/shared';
import { blankFilter, draftProblems, emptyQuery, groupChoices, opLabel, opsFor, saveReportSchema, withOp } from './reportBuilder';

const claims: DatasetDto = {
  dataset: 'Claims',
  label: 'Claims',
  fields: [
    { key: 'status', label: 'Status', type: 'enum', groupable: true, aggregatable: false, options: [{ code: 'Submitted', label: 'Submitted' }] },
    { key: 'institution', label: 'College', type: 'text', groupable: true, aggregatable: false, options: null },
    { key: 'submittedAt', label: 'Submitted', type: 'date', groupable: true, aggregatable: false, options: null },
    { key: 'attemptCount', label: 'Attempts', type: 'number', groupable: false, aggregatable: true, options: null },
  ],
};

describe('report builder', () => {
  it('starts with the first groupable field, a count and bars', () => {
    expect(emptyQuery(claims)).toEqual({
      dataset: 'Claims',
      rows: ['status'],
      columns: [],
      values: [{ field: null, aggregate: 'count' }],
      filters: [],
      chartType: 'bar',
    });
  });

  it('offers operators by field type and words them for dates', () => {
    expect(opsFor('enum')).toEqual(['eq', 'in']);
    expect(opsFor('date')).toEqual(['eq', 'gte', 'lte', 'between']);
    expect(opLabel('gte', 'date')).toBe('is on or after');
    expect(opLabel('gte', 'number')).toBe('is at least');
  });

  it('sizes filter values to the operator', () => {
    const date = claims.fields[2];
    if (!date) throw new Error('fixture');
    const filter = blankFilter(date);
    expect(filter).toEqual({ field: 'submittedAt', op: 'eq', values: [''] });
    expect(withOp({ ...filter, values: ['2026-12-01'] }, 'between').values).toEqual(['2026-12-01', '']);
    expect(withOp({ field: 'status', op: 'in', values: ['Submitted', 'Delivered'] }, 'eq').values).toEqual(['Submitted']);
    expect(withOp({ field: 'status', op: 'eq', values: [''] }, 'in').values).toEqual(['']);
  });

  it('lists what to fix before Run', () => {
    const query = emptyQuery(claims);
    expect(draftProblems(query)).toEqual([]);
    expect(draftProblems({ ...query, rows: [] })).toEqual(['Choose at least one field for rows.']);
    expect(draftProblems({ ...query, rows: ['status', 'institution'], columns: ['submittedAt', 'x'] })[0]).toMatch(/at most 3/);
    expect(draftProblems({ ...query, values: [{ field: null, aggregate: 'sum' }] })[0]).toMatch(/Choose a field/);
    expect(draftProblems({ ...query, filters: [{ field: 'status', op: 'eq', values: [' '] }] })[0]).toMatch(/Give every filter/);
  });

  it('offers each groupable field once across rows and columns', () => {
    const query = { ...emptyQuery(claims), columns: ['institution'] };
    expect(groupChoices(claims, query).map((field) => field.key)).toEqual(['submittedAt']);
    expect(groupChoices(claims, query, 'status').map((field) => field.key)).toEqual(['status', 'submittedAt']);
  });

  it('checks the saved report name', () => {
    expect(saveReportSchema.safeParse({ name: '  ', sharedWithRoles: [] }).success).toBe(false);
    expect(saveReportSchema.safeParse({ name: 'x'.repeat(151), sharedWithRoles: [] }).success).toBe(false);
    expect(saveReportSchema.parse({ name: ' Claims ', sharedWithRoles: ['ReadOnly'] }).name).toBe('Claims');
  });
});
