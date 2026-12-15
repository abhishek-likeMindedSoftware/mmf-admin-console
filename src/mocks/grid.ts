import type { ColumnValueDto, GridResult } from '@mmf/shared';
import { humanize } from '@mmf/shared';
import { filterFromParam, type GridFilter, type GridSort, PAGE_SIZES } from '@/components/grid/gridQuery';
import { fail } from './http';

// The mock side of the grid contract (DHE_CONSOLE_PLAN.md section 8.1), with the API's semantics: case-insensitive eq
// and contains, dates as whole UTC days, the key as the last sort level, groups over the whole filtered set.

export type GridCell = string | number | boolean | null;
export type GridColumnType = 'text' | 'number' | 'date' | 'enum' | 'bool';

export interface MockGridColumn<T> {
  get: (row: T) => GridCell;
  type: GridColumnType;
  /** A list field (a user's roles): filters match any item and `/values` counts each one. `get` still sorts. */
  many?: (row: T) => string[];
  /** The label `/values` and groups show for a value; enums default to sentence case. */
  label?: (value: string) => string;
}

export interface MockGridDef<T> {
  name: string;
  key: (row: T) => string;
  columns: Record<string, MockGridColumn<T>>;
  searchFields: string[];
  defaultSort: GridSort[];
}

const MAX_VALUES = 200;
const MAX_EXPORT = 50_000;

type Parsed = {
  filters: GridFilter[];
  sort: GridSort[];
  q: string;
  page: number;
  pageSize: number;
  groupBy: string | null;
};

const text = (value: GridCell) => (value === null ? '' : String(value));
const day = (value: GridCell) => text(value).slice(0, 10);
const blank = (value: GridCell) => value === null || value === '';

function labelOf<T>(column: MockGridColumn<T>, value: string): string {
  if (column.label) return column.label(value);
  if (column.type === 'enum') return humanize(value);
  if (column.type === 'bool') return value === 'true' ? 'Yes' : 'No';
  return value;
}

function compare(a: GridCell, b: GridCell, type: GridColumnType): number {
  if (blank(a) || blank(b)) return blank(a) === blank(b) ? 0 : blank(a) ? -1 : 1;
  if (type === 'number') return Number(a) - Number(b);
  return text(a).localeCompare(text(b), undefined, { sensitivity: 'base' });
}

function matchesMany(items: string[], filter: GridFilter): boolean {
  const list = items.map((item) => item.toLowerCase());
  const wanted = filter.values.map((item) => item.toLowerCase());
  switch (filter.op) {
    case 'isnull':
      return list.length === 0;
    case 'notnull':
      return list.length > 0;
    case 'ne':
      return !list.includes(wanted[0] ?? '');
    case 'contains':
      return list.some((item) => item.includes(wanted[0] ?? ''));
    default:
      return list.some((item) => wanted.includes(item));
  }
}

function matches<T>(row: T, filter: GridFilter, column: MockGridColumn<T>): boolean {
  if (column.many) return matchesMany(column.many(row), filter);
  const value = column.get(row);
  const cell = column.type === 'date' ? day(value) : text(value).toLowerCase();
  const wanted = filter.values.map((item) => (column.type === 'date' ? item.slice(0, 10) : item.toLowerCase()));
  const first = wanted[0] ?? '';
  switch (filter.op) {
    case 'isnull':
      return blank(value);
    case 'notnull':
      return !blank(value);
    case 'eq':
      return column.type === 'number' ? Number(value) === Number(first) : cell === first;
    case 'ne':
      return column.type === 'number' ? Number(value) !== Number(first) : cell !== first;
    case 'in':
      return wanted.includes(cell);
    case 'contains':
      return cell.includes(first);
    case 'gte':
      return !blank(value) && (column.type === 'number' ? Number(value) >= Number(first) : cell >= first);
    case 'lte':
      return !blank(value) && (column.type === 'number' ? Number(value) <= Number(first) : cell <= first);
  }
}

function parse<T>(url: URL, def: MockGridDef<T>): Parsed | Response {
  const params = url.searchParams;
  const filters: GridFilter[] = [];
  for (const param of params.getAll('filter')) {
    const filter = filterFromParam(param);
    if (!filter || !(filter.field in def.columns)) return fail(400, 'VALIDATION_FAILED', `Unknown filter "${param}".`);
    filters.push(filter);
  }
  const sort: GridSort[] = [];
  for (const part of (params.get('sort') ?? '').split(',').filter(Boolean)) {
    const [field = '', dir = 'asc'] = part.split(':');
    if (!(field in def.columns) || !['asc', 'desc'].includes(dir)) {
      return fail(400, 'VALIDATION_FAILED', `Unknown sort "${part}".`);
    }
    sort.push({ field, desc: dir === 'desc' });
  }
  const groupBy = params.get('groupBy');
  if (groupBy && !(groupBy in def.columns)) return fail(400, 'VALIDATION_FAILED', `Unknown group "${groupBy}".`);
  const pageSize = Number(params.get('pageSize') ?? 50);
  return {
    filters,
    sort: sort.length ? sort : def.defaultSort,
    q: (params.get('q') ?? '').trim().toLowerCase(),
    page: Math.max(1, Number(params.get('page') ?? 1) || 1),
    pageSize: Math.min(Math.max(...PAGE_SIZES), Math.max(1, pageSize || 50)),
    groupBy,
  };
}

function filtered<T>(rows: T[], def: MockGridDef<T>, query: Parsed, skipField?: string): T[] {
  return rows.filter((row) => {
    if (
      query.q &&
      !def.searchFields.some((field) =>
        text(def.columns[field]?.get(row) ?? null)
          .toLowerCase()
          .includes(query.q),
      )
    ) {
      return false;
    }
    return query.filters.every((filter) => {
      const column = def.columns[filter.field];
      return filter.field === skipField || !column || matches(row, filter, column);
    });
  });
}

function sorted<T>(rows: T[], def: MockGridDef<T>, sort: GridSort[]): T[] {
  return [...rows].sort((a, b) => {
    for (const level of sort) {
      const column = def.columns[level.field];
      if (!column) continue;
      const result = compare(column.get(a), column.get(b), column.type);
      if (result) return level.desc ? -result : result;
    }
    return def.key(a).localeCompare(def.key(b));
  });
}

/** `GET /console/{grid}`: one page, or the 400 envelope for an unknown field or operator. */
export function gridPage<T, TRow>(
  rows: T[],
  url: URL,
  def: MockGridDef<T>,
  toRow: (row: T) => TRow,
): Response | GridResult<TRow> {
  const query = parse(url, def);
  if (query instanceof Response) return query;
  const sort = query.groupBy ? [{ field: query.groupBy, desc: false }, ...query.sort] : query.sort;
  const all = sorted(filtered(rows, def, query), def, sort);
  const groupColumn = query.groupBy ? def.columns[query.groupBy] : undefined;
  return {
    items: all.slice((query.page - 1) * query.pageSize, query.page * query.pageSize).map(toRow),
    page: query.page,
    pageSize: query.pageSize,
    totalCount: all.length,
    groups: groupColumn ? countValues(all, groupColumn, true) : null,
  };
}

function countValues<T>(rows: T[], column: MockGridColumn<T>, keepBlank: boolean): ColumnValueDto[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (column.many) {
      for (const item of column.many(row)) counts.set(item, (counts.get(item) ?? 0) + 1);
      continue;
    }
    const value = column.get(row);
    if (blank(value) && !keepBlank) continue;
    const key = column.type === 'date' ? day(value) : text(value);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const values = [...counts].map(([value, count]) => ({
    value,
    label: value ? labelOf(column, value) : '(Blank)',
    count,
  }));
  return keepBlank ? values : values.sort((a, b) => a.label.localeCompare(b.label)).slice(0, MAX_VALUES);
}

/** `GET /console/{grid}/values?field=`: distinct values with counts, ignoring the field's own filter. */
export function gridValues<T>(rows: T[], url: URL, def: MockGridDef<T>): Response | ColumnValueDto[] {
  const field = url.searchParams.get('field') ?? '';
  const column = def.columns[field];
  if (!column) return fail(400, 'VALIDATION_FAILED', `Unknown field "${field}".`);
  const query = parse(url, def);
  if (query instanceof Response) return query;
  return countValues(filtered(rows, def, query, field), column, false);
}

const csvCell = (value: string) =>
  /[",\r\n]/.test(value) || /^[=+\-@]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

/**
 * `GET /console/{grid}/export`: the filtered, sorted rows as CSV. The API also writes Excel; the mock answers both
 * formats with CSV.
 */
export function gridExport<T>(rows: T[], url: URL, def: MockGridDef<T>, headers: Record<string, string>): Response {
  const query = parse(url, def);
  if (query instanceof Response) return query;
  const all = sorted(filtered(rows, def, query), def, query.sort);
  if (all.length > MAX_EXPORT) return fail(400, 'EXPORT_TOO_LARGE', `Exports are limited to ${MAX_EXPORT} rows.`);
  const fields = (url.searchParams.get('columns') ?? '').split(',').filter((field) => field in def.columns);
  const columns = fields.length ? fields : Object.keys(headers);
  const lines = [
    columns.map((field) => csvCell(headers[field] ?? field)).join(','),
    ...all.map((row) =>
      columns
        .map((field) => {
          const column = def.columns[field];
          const value = column ? text(column.get(row)) : '';
          return csvCell(
            column && value && (column.type === 'enum' || column.type === 'bool' || column.label)
              ? labelOf(column, value)
              : value,
          );
        })
        .join(','),
    ),
  ];
  const name = `${def.name}-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response(lines.join('\r\n'), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${name}"` },
  });
}
