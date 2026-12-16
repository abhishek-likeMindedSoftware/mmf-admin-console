import type { ReportResultDto } from '@mmf/shared';
import { useState } from 'react';
import { CHART_BAR_LIMIT, cellText, chartBars, chartScale, seriesClass, share, topBars, totalCells } from './reports';

// The parts of a report page shared by the standard reports and the report builder: downloads, chart and table.

/** CSV and Excel download buttons with a busy state and a polite failure message. */
export function DownloadButtons({ onDownload }: { onDownload: (format: 'csv' | 'xlsx') => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const download = async (format: 'csv' | 'xlsx') => {
    setFailed(false);
    setBusy(true);
    try {
      await onDownload(format);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="d-flex flex-column align-items-end gap-1">
      <div className="btn-group">
        <button type="button" className="btn btn-outline-primary" disabled={busy} onClick={() => void download('csv')}>
          <i className="bi bi-filetype-csv me-2" aria-hidden="true" />
          Download CSV
        </button>
        <button type="button" className="btn btn-outline-primary" disabled={busy} onClick={() => void download('xlsx')}>
          <i className="bi bi-file-earmark-excel me-2" aria-hidden="true" />
          Download Excel
        </button>
      </div>
      <div aria-live="polite" className="small text-danger">
        {failed && 'We could not download the report. Try again.'}
      </div>
    </div>
  );
}

/** The chart is a picture of the table below, so it is hidden from screen readers; the legend names each colour. */
export function ReportChart({ report }: { report: ReportResultDto }) {
  const chart = report.chart;
  if (!chart) return null;
  const all = chartBars(report);
  const legend = (
    <ul className="list-inline small mb-3">
      {chart.series.map((series, index) => (
        <li key={series.key} className="list-inline-item me-3">
          <span className={`d-inline-block rounded-1 me-1 align-middle ${seriesClass(index)}`} style={{ width: '0.75rem', height: '0.75rem' }} />
          {series.label}
        </li>
      ))}
    </ul>
  );

  if (chart.type === 'line') {
    const scale = chartScale(all, true);
    const first = all[0];
    const last = all[all.length - 1];
    return (
      <div aria-hidden="true">
        {legend}
        <div className="d-flex align-items-end gap-1 border-bottom" style={{ height: '10rem' }}>
          {all.map((bar, index) => (
            <div key={`${bar.label}-${String(index)}`} className="flex-fill d-flex flex-column-reverse h-100" title={bar.label}>
              {bar.values.map((value, series) => (
                <div key={chart.series[series]?.key ?? series} className={seriesClass(series)} style={{ height: share(value, scale) }} />
              ))}
            </div>
          ))}
        </div>
        <div className="d-flex justify-content-between small text-secondary mt-1">
          <span>{first?.label}</span>
          <span>{last?.label}</span>
        </div>
      </div>
    );
  }

  const stacked = chart.type === 'stackedBar';
  const bars = topBars(all);
  const scale = chartScale(bars, stacked);
  return (
    <div aria-hidden="true">
      {legend}
      {bars.length < all.length && (
        <p className="small text-secondary">
          Showing the {CHART_BAR_LIMIT} largest of {all.length}. The table has every row.
        </p>
      )}
      <ol className="list-unstyled d-flex flex-column gap-2 mb-0">
        {bars.map((bar, index) => (
          <li key={`${bar.label}-${String(index)}`} className="row g-2 align-items-center">
            <span className="col-12 col-md-3 small text-truncate">{bar.label}</span>
            <span className="col-12 col-md-9">
              {stacked ? (
                <span className="progress" style={{ height: '1rem' }}>
                  {bar.values.map((value, series) => (
                    <span key={chart.series[series]?.key ?? series} className={`progress-bar ${seriesClass(series)}`} style={{ width: share(value, scale) }} />
                  ))}
                </span>
              ) : (
                bar.values.map((value, series) => (
                  <span key={chart.series[series]?.key ?? series} className="progress mb-1" style={{ height: '0.5rem' }}>
                    <span className={`progress-bar ${seriesClass(series)}`} style={{ width: share(value, scale) }} />
                  </span>
                ))
              )}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const isFigure = (type: string) => type === 'number' || type === 'money' || type === 'percent';

export function ReportTable({ report }: { report: ReportResultDto }) {
  if (report.rows.length === 0) return <p className="mb-0">No rows match these filters.</p>;
  const totals = totalCells(report);
  return (
    <div className="table-responsive">
      <table className="table table-sm table-striped align-middle mb-0">
        <caption className="visually-hidden">{report.name}</caption>
        <thead>
          <tr>
            {report.columns.map((column) => (
              <th key={column.key} scope="col" className={isFigure(column.type) ? 'text-end' : undefined}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {report.rows.map((row, index) => (
            <tr key={index}>
              {report.columns.map((column) => (
                <td key={column.key} className={isFigure(column.type) ? 'text-end tabular-nums' : undefined}>
                  {cellText(column, row[column.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {totals.length > 0 && (
          <tfoot>
            <tr className="fw-semibold">
              {report.columns.map((column, index) => (
                <td key={column.key} className={isFigure(column.type) ? 'text-end tabular-nums' : undefined}>
                  {totals[index]}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
