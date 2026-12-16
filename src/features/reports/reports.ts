import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatNumber,
  type ReportCell,
  type ReportCode,
  type ReportColumnDto,
  type ReportParams,
  type ReportResultDto,
} from '@mmf/shared';

/** The query keys a report reads from the page URL, the same names the API takes. */
export const REPORT_PARAM_KEYS = ['term', 'from', 'to', 'institution', 'segment', 'status'] as const satisfies readonly (keyof ReportParams)[];

export const REPORT_ICONS: Record<ReportCode, string> = {
  participation: 'bi-people',
  'offers-by-institution': 'bi-building',
  'claims-activity': 'bi-graph-up',
  'institution-activity': 'bi-send-check',
  'offer-file-status': 'bi-file-earmark-spreadsheet',
  'exceptions-aging': 'bi-hourglass-split',
};

/** Fill classes for the chart series, in order; each pairs with a legend swatch. */
export const SERIES_CLASSES = ['bg-primary', 'bg-success', 'bg-warning', 'bg-info', 'bg-secondary'] as const;

export const seriesClass = (index: number) => SERIES_CLASSES[index % SERIES_CLASSES.length] ?? 'bg-primary';

/** The report filters in the URL, with blanks left out. */
export function paramsFrom(search: URLSearchParams): ReportParams {
  const params: ReportParams = {};
  for (const key of REPORT_PARAM_KEYS) {
    const value = search.get(key)?.trim();
    if (value) params[key] = value;
  }
  return params;
}

/** The URL with one filter set, or removed when blank. */
export function withParam(search: URLSearchParams, key: string, value: string): URLSearchParams {
  const next = new URLSearchParams(search);
  if (value) next.set(key, value);
  else next.delete(key);
  return next;
}

/** A cell as text: numbers grouped, percents with %, dates as "Mar 14, 2027", times in Eastern Time. Blank for none. */
export function cellText(column: ReportColumnDto, value: ReportCell | undefined): string {
  if (value === null || value === undefined || value === '') return '';
  switch (column.type) {
    case 'number':
      return typeof value === 'number' ? formatNumber(value) : value;
    case 'money':
      return typeof value === 'number' ? formatMoney(value) : value;
    case 'percent':
      return `${String(value)}%`;
    case 'date':
      return formatDate(String(value));
    case 'dateTime':
      return formatDateTime(String(value));
    default:
      return String(value);
  }
}

/** The totals row: "Total" under the first column, each sum or percent under its column, blank elsewhere. */
export function totalCells(report: ReportResultDto): string[] {
  const totals = report.totals;
  if (!totals) return [];
  return report.columns.map((column, index) => {
    const total = totals[column.key];
    if (total !== undefined) return cellText(column, total);
    return index === 0 ? 'Total' : '';
  });
}

export interface ChartBar {
  label: string;
  values: number[];
  total: number;
}

/** The chart's bars: one per row, labelled by the x column, with each series' value (non-numbers count as 0). */
export function chartBars(report: ReportResultDto): ChartBar[] {
  const chart = report.chart;
  if (!chart) return [];
  const xColumn = report.columns.find((column) => column.key === chart.xKey);
  return report.rows.map((row) => {
    const values = chart.series.map((series) => {
      const value = row[series.key];
      return typeof value === 'number' ? value : 0;
    });
    const x = row[chart.xKey] ?? null;
    return {
      label: xColumn ? cellText(xColumn, x) : String(x ?? ''),
      values,
      total: values.reduce((sum, value) => sum + value, 0),
    };
  });
}

/** The scale a chart's bars share: the largest stack for stacked charts, the largest single value otherwise; never 0. */
export function chartScale(bars: ChartBar[], stacked: boolean): number {
  const largest = Math.max(0, ...bars.map((bar) => (stacked ? bar.total : Math.max(0, ...bar.values))));
  return largest > 0 ? largest : 1;
}

/** A part of the scale as a CSS width or height percent, to one decimal. */
export const share = (value: number, scale: number) => `${String(Math.round((value * 1000) / scale) / 10)}%`;

/** Horizontal charts show at most this many bars, the largest first; the table below has every row. */
export const CHART_BAR_LIMIT = 20;

/** The largest bars first, at most `limit` of them; bars that tie keep their table order. */
export function topBars(bars: ChartBar[], limit = CHART_BAR_LIMIT): ChartBar[] {
  return bars.length <= limit ? bars : [...bars].sort((a, b) => b.total - a.total).slice(0, limit);
}
