import type { GridFilterOp } from '@mmf/shared';

// The grid query (DHE_CONSOLE_PLAN.md section 8.1 "Grid queries"): the same names in the page URL and the API call,
// so a filtered view can be bookmarked and shared.

export interface GridSort {
  field: string;
  desc: boolean;
}

export interface GridFilter {
  field: string;
  op: GridFilterOp;
  /** One value; `in` takes several; `isnull` and `notnull` take none. */
  values: string[];
}

export interface GridState {
  page: number;
  pageSize: number;
  sort: GridSort[];
  q: string;
  filters: GridFilter[];
  groupBy: string | null;
}

export const PAGE_SIZES = [25, 50, 100, 200] as const;
export const DEFAULT_PAGE_SIZE = 50;

const OPS: GridFilterOp[] = ['eq', 'ne', 'in', 'contains', 'gte', 'lte', 'isnull', 'notnull'];

/** `a|b` with `|` and `\` escaped inside a value. */
export const joinValues = (values: string[]) =>
  values.map((value) => value.replace(/[\\|]/g, (c) => `\\${c}`)).join('|');

export function splitValues(text: string): string[] {
  const values: string[] = [];
  let current = '';
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charAt(i);
    if (c === '\\' && i + 1 < text.length) {
      current += text.charAt(i + 1);
      i += 1;
    } else if (c === '|') {
      values.push(current);
      current = '';
    } else current += c;
  }
  values.push(current);
  return values;
}

export const filterToParam = (filter: GridFilter) =>
  `${filter.field}:${filter.op}:${filter.op === 'in' ? joinValues(filter.values) : (filter.values[0] ?? '')}`;

export function filterFromParam(param: string): GridFilter | null {
  const first = param.indexOf(':');
  const second = param.indexOf(':', first + 1);
  if (first < 1 || second < 0) return null;
  const op = param.slice(first + 1, second) as GridFilterOp;
  if (!OPS.includes(op)) return null;
  const raw = param.slice(second + 1);
  const values = op === 'in' ? splitValues(raw) : op === 'isnull' || op === 'notnull' ? [] : [raw];
  return { field: param.slice(0, first), op, values };
}

export const emptyGridState = (defaults?: Partial<GridState>): GridState => ({
  page: 1,
  pageSize: DEFAULT_PAGE_SIZE,
  sort: [],
  q: '',
  filters: [],
  groupBy: null,
  ...defaults,
});

/** The query the API takes. `extra` adds `field` (values) or `format` and `columns` (export). */
export function toSearchParams(state: GridState, extra: Record<string, string> = {}): URLSearchParams {
  const params = new URLSearchParams();
  params.set('page', String(state.page));
  params.set('pageSize', String(state.pageSize));
  if (state.sort.length) params.set('sort', state.sort.map((s) => `${s.field}:${s.desc ? 'desc' : 'asc'}`).join(','));
  if (state.q.trim()) params.set('q', state.q.trim());
  for (const filter of state.filters) params.append('filter', filterToParam(filter));
  if (state.groupBy) params.set('groupBy', state.groupBy);
  for (const [key, value] of Object.entries(extra)) params.set(key, value);
  return params;
}

const positive = (text: string | null, fallback: number) => {
  const value = Number(text);
  return Number.isInteger(value) && value > 0 ? value : fallback;
};

/** Reads the grid state from a page URL, falling back to the defaults for anything missing or malformed. */
export function fromSearchParams(params: URLSearchParams, defaults: GridState): GridState {
  const sortText = params.get('sort');
  const pageSize = positive(params.get('pageSize'), defaults.pageSize);
  return {
    page: positive(params.get('page'), 1),
    pageSize: (PAGE_SIZES as readonly number[]).includes(pageSize) ? pageSize : defaults.pageSize,
    sort: sortText
      ? sortText
          .split(',')
          .map((part) => part.split(':'))
          .filter(([field]) => !!field)
          .map(([field = '', dir]) => ({ field, desc: dir === 'desc' }))
      : defaults.sort,
    q: params.get('q') ?? defaults.q,
    filters: params.has('filter')
      ? params
          .getAll('filter')
          .map(filterFromParam)
          .filter((item): item is GridFilter => !!item)
      : defaults.filters,
    groupBy: params.get('groupBy') ?? defaults.groupBy,
  };
}

/** Filters on other fields only (the column values menu ignores its own column's filter, as the API does). */
export const withoutField = (filters: GridFilter[], field: string) =>
  filters.filter((filter) => filter.field !== field);
