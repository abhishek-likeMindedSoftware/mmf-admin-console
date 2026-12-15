import { humanize } from '@mmf/shared';
import type { GridFilter, GridState } from './gridQuery';
import type { GridColumn } from './types';

/** Replaces every filter on the field (none clears it) and goes back to page 1. */
export function setFieldFilters(state: GridState, field: string, filters: GridFilter[]): GridState {
  return { ...state, page: 1, filters: [...state.filters.filter((filter) => filter.field !== field), ...filters] };
}

/** The filter row's value for a field: the text, number or day it holds. */
export function filterRowValue(state: GridState, field: string): string {
  const filter = state.filters.find((item) => item.field === field && item.op !== 'in' && item.op !== 'lte');
  return filter?.values[0] ?? '';
}

export const labelFor = <T>(column: GridColumn<T> | undefined, value: string) =>
  column?.valueLabel ? column.valueLabel(value) : column?.filter === 'values' ? humanize(value) : value;

const OP_TEXT: Record<GridFilter['op'], string> = {
  eq: '=',
  ne: '≠',
  in: 'is any of',
  contains: 'contains',
  gte: 'on or after',
  lte: 'on or before',
  isnull: 'is blank',
  notnull: 'is not blank',
};

/** One readable line per field for the filter summary, such as "District = Lawrence". */
export function describeFilters<T>(filters: GridFilter[], columns: GridColumn<T>[]) {
  const fields = [...new Set(filters.map((filter) => filter.field))];
  return fields.map((field) => {
    const column = columns.find((item) => item.field === field);
    const header = column?.header ?? humanize(field);
    const own = filters.filter((filter) => filter.field === field);
    const [from, to] = [own.find((f) => f.op === 'gte'), own.find((f) => f.op === 'lte')];
    if (from && to && from.values[0] === to.values[0]) return { field, text: `${header} = ${from.values[0] ?? ''}` };
    const text = own
      .map((filter) => {
        const values = filter.values.map((value) => labelFor(column, value));
        return `${header} ${OP_TEXT[filter.op]}${values.length ? ` ${values.join(', ')}` : ''}`;
      })
      .join(' and ');
    return { field, text };
  });
}
