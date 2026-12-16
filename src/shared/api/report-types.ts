// The standard reports (DHE_CONSOLE_PLAN.md section 8.3 "Reports"). Hand-written to match the API.
import type { ConsoleRole, UserRef } from './console-types';
import type { IsoDateTime, LookupItem } from './types';

export type ReportCode =
  | 'participation'
  | 'offers-by-institution'
  | 'claims-activity'
  | 'institution-activity'
  | 'offer-file-status'
  | 'exceptions-aging';

export interface ReportSummaryDto {
  code: ReportCode;
  name: string;
  description: string;
}

/** The reports the caller may run, and the saved report builder reports they own or that are shared with their role. */
export interface ReportListDto {
  standard: ReportSummaryDto[];
  saved: SavedReportDto[];
}

/** `dates` is a from/to pair (query keys `from` and `to`); a select's options are codes with labels. */
export interface ReportFilterDefDto {
  key: string;
  label: string;
  type: 'dateRange' | 'select';
  options: LookupItem[] | null;
}

/** `date` values are yyyy-mm-dd; `dateTime` values are UTC ISO times; `percent` values are whole percents. */
export type ReportColumnType = 'text' | 'number' | 'money' | 'percent' | 'date' | 'dateTime';

export interface ReportColumnDto {
  key: string;
  label: string;
  type: ReportColumnType;
}

export interface ChartSeriesDto {
  key: string;
  label: string;
}

export interface ChartSpecDto {
  type: 'line' | 'bar' | 'stackedBar';
  xKey: string;
  series: ChartSeriesDto[];
}

export type ReportCell = string | number | null;

export interface ReportResultDto {
  /** A standard report code, or `builder:{dataset}` for a report builder run. */
  code: ReportCode | (string & {});
  name: string;
  generatedAt: IsoDateTime;
  filters: ReportFilterDefDto[];
  /** The values the report used, by query key (the term is always there except for date-only reports). */
  appliedFilters: Record<string, string>;
  chart: ChartSpecDto | null;
  columns: ReportColumnDto[];
  rows: Record<string, ReportCell>[];
  /** Column sums (and recomputed percents); null when the rows do not add up (Offer File Status). */
  totals: Record<string, number> | null;
}

/** The query a report takes; every value optional. */
export interface ReportParams {
  term?: string;
  from?: string;
  to?: string;
  institution?: string;
  segment?: string;
  status?: string;
}

// ---------- report builder ----------
export type ReportDataset = 'Students' | 'Offers' | 'Claims' | 'Deliveries' | 'WorkItems';
export type ReportFieldType = 'text' | 'number' | 'money' | 'date' | 'enum' | 'boolean';
export type ReportAggregate = 'count' | 'sum' | 'avg' | 'min' | 'max';
export type ReportFilterOp = 'eq' | 'in' | 'gte' | 'lte' | 'between';
export type ReportChartType = 'bar' | 'line' | 'stackedBar' | 'none';

/** Groupable fields can be rows, columns and filters; aggregatable ones can be summed and averaged. */
export interface DatasetFieldDto {
  key: string;
  label: string;
  type: ReportFieldType;
  groupable: boolean;
  aggregatable: boolean;
  /** The values of an enum or boolean field. */
  options: LookupItem[] | null;
}

export interface DatasetDto {
  dataset: ReportDataset;
  label: string;
  fields: DatasetFieldDto[];
}

/** `count` takes no field. */
export interface ReportValueDef {
  field: string | null;
  aggregate: ReportAggregate;
}

/** One value for eq, gte and lte, one or more for in, two (from, to) for between. */
export interface ReportFilterRule {
  field: string;
  op: ReportFilterOp;
  values: string[];
}

export interface ReportBuilderQuery {
  dataset: ReportDataset;
  rows: string[];
  columns: string[];
  values: ReportValueDef[];
  filters: ReportFilterRule[];
  chartType: ReportChartType;
}

/** At most 5,000 rows are listed; `rowCount` counts them all. */
export interface ReportBuilderResultDto extends ReportResultDto {
  rowCount: number;
  truncated: boolean;
}

export interface SavedReportDto {
  id: string;
  name: string;
  dataset: ReportDataset;
  definition: ReportBuilderQuery;
  owner: UserRef;
  sharedWithRoles: ConsoleRole[];
  /** True for the owner only. */
  canEdit: boolean;
  updatedAt: IsoDateTime;
}

export interface SaveReportRequest {
  name: string;
  definition: ReportBuilderQuery;
  sharedWithRoles: ConsoleRole[];
}
