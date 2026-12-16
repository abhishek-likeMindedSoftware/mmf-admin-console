import type {
  BuiltInRole,
  DatasetDto,
  DatasetFieldDto,
  ReportAggregate,
  ReportBuilderQuery,
  ReportChartType,
  ReportFieldType,
  ReportFilterOp,
  ReportFilterRule,
} from '@mmf/shared';
import { z } from 'zod';

// The report builder's rules on the page. They mirror the API's checks so most mistakes show before Run; the API still checks.

/** Rows and columns together (the API's limit). */
export const MAX_GROUP_FIELDS = 3;
export const MAX_VALUES = 5;
export const SAVED_NAME_MAX = 150;

export const AGGREGATE_LABELS: Record<ReportAggregate, string> = {
  count: 'Count of rows',
  sum: 'Sum',
  avg: 'Average',
  min: 'Lowest',
  max: 'Highest',
};

export const CHART_LABELS: Record<ReportChartType, string> = {
  none: 'No chart',
  bar: 'Bars',
  stackedBar: 'Stacked bars',
  line: 'Columns by date',
};

/** The roles a saved report can be shared with (DHE staff only can share). */
export const SHARE_ROLES: { value: BuiltInRole; label: string }[] = [
  { value: 'SuperAdministrator', label: 'Super Administrator' },
  { value: 'ProgramAdministrator', label: 'Program Administrator' },
  { value: 'OperationsAnalyst', label: 'Operations Analyst' },
  { value: 'ReadOnly', label: 'Read-only' },
  { value: 'InstitutionUser', label: 'Institution User' },
];

/** The operators a field type takes: values are picked or typed; numbers and dates also take ranges. */
export function opsFor(type: ReportFieldType): ReportFilterOp[] {
  return type === 'number' || type === 'money' || type === 'date' ? ['eq', 'gte', 'lte', 'between'] : ['eq', 'in'];
}

export function opLabel(op: ReportFilterOp, type: ReportFieldType): string {
  const isDate = type === 'date';
  switch (op) {
    case 'eq':
      return isDate ? 'is on' : 'is';
    case 'in':
      return 'is any of';
    case 'gte':
      return isDate ? 'is on or after' : 'is at least';
    case 'lte':
      return isDate ? 'is on or before' : 'is at most';
    case 'between':
      return 'is between';
  }
}

/** How many values an operator takes: `in` takes one or more (one to start). */
const valueCount = (op: ReportFilterOp) => (op === 'between' ? 2 : 1);

/** A new filter on a field, with its first operator and empty values. */
export function blankFilter(field: DatasetFieldDto): ReportFilterRule {
  const op = opsFor(field.type)[0] ?? 'eq';
  return { field: field.key, op, values: Array.from({ length: valueCount(op) }, () => '') };
}

/** The filter with another operator, keeping the values that still fit. */
export function withOp(rule: ReportFilterRule, op: ReportFilterOp): ReportFilterRule {
  const wanted = valueCount(op);
  const values = op === 'in' ? rule.values.filter(Boolean) : rule.values.slice(0, wanted);
  while (op !== 'in' && values.length < wanted) values.push('');
  return { ...rule, op, values: op === 'in' && values.length === 0 ? [''] : values };
}

/** A starting definition: the dataset's first groupable field as rows, a count, and bars. */
export function emptyQuery(dataset: DatasetDto): ReportBuilderQuery {
  const first = dataset.fields.find((field) => field.groupable);
  return {
    dataset: dataset.dataset,
    rows: first ? [first.key] : [],
    columns: [],
    values: [{ field: null, aggregate: 'count' }],
    filters: [],
    chartType: 'bar',
  };
}

/** What to fix before Run, in plain words; empty when the definition can run. */
export function draftProblems(query: ReportBuilderQuery): string[] {
  const problems: string[] = [];
  if (query.rows.length === 0) problems.push('Choose at least one field for rows.');
  if (query.rows.length + query.columns.length > MAX_GROUP_FIELDS) {
    problems.push(`Choose at most ${String(MAX_GROUP_FIELDS)} fields for rows and columns together.`);
  }
  if (query.values.length > MAX_VALUES) problems.push(`Choose at most ${String(MAX_VALUES)} values.`);
  if (query.values.some((value) => value.aggregate !== 'count' && !value.field)) problems.push('Choose a field for each sum, average, lowest or highest.');
  if (query.filters.some((filter) => filter.values.length === 0 || filter.values.some((value) => !value.trim()))) {
    problems.push('Give every filter its values, or remove it.');
  }
  return problems;
}

/** The fields not used yet as rows or columns, plus the one in this slot, for a row or column picker. */
export function groupChoices(dataset: DatasetDto, query: ReportBuilderQuery, current?: string): DatasetFieldDto[] {
  const used = new Set([...query.rows, ...query.columns]);
  return dataset.fields.filter((field) => field.groupable && (field.key === current || !used.has(field.key)));
}

export const saveReportSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(SAVED_NAME_MAX, `Use at most ${String(SAVED_NAME_MAX)} characters.`),
  sharedWithRoles: z.array(z.string()),
});

export type SaveReportForm = z.infer<typeof saveReportSchema>;
