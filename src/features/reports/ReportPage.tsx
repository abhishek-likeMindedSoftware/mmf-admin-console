import {
  DateField,
  ErrorState,
  formatDateTime,
  isIsoDate,
  LoadingPlaceholder,
  PageHeader,
  type ReportFilterDefDto,
  SectionCard,
  toApiError,
} from '@mmf/shared';
import { useId } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { downloadReport, REPORT_MAX_AGE_SECONDS, useReportQuery } from '@/api/reportsApi';
import { paths } from '@/app/paths';
import { paramsFrom, withParam } from './reports';
import { DownloadButtons, ReportChart, ReportTable } from './ReportView';

/** Placeholder labels for a select left on "all". */
const ALL_LABELS: Record<string, string> = { institution: 'All colleges', segment: 'All segments', status: 'Any status' };

/**
 * `/reports/:code` (DHE_CONSOLE_PLAN.md section 8.3 "Reports", C10): one standard report with its filters (kept in the URL),
 * a chart and the table, and CSV or Excel download with the same filters. The API scopes a college user to their college.
 */
export function ReportPage() {
  const { code = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const params = paramsFrom(searchParams);
  const report = useReportQuery({ code, params }, { refetchOnMountOrArgChange: REPORT_MAX_AGE_SECONDS });
  // RTK Query keeps the last report that loaded in `data`, so while a bad filter is fixed the filter controls stay on screen.
  const shown = report.data?.code === code ? report.data : null;
  const error = report.error ? toApiError(report.error) : null;
  const fieldErrors = error?.status === 400 ? Object.values(error.fieldErrors).flat() : [];

  const setParam = (key: string, value: string) => setSearchParams((current) => withParam(current, key, value), { replace: true });

  return (
    <>
      <PageHeader
        title={shown?.name ?? 'Report'}
        subtitle={shown ? `Generated ${formatDateTime(shown.generatedAt)}.` : undefined}
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Reports', to: paths.reports },
          { label: shown?.name ?? 'Report' },
        ]}
        actions={
          report.currentData ? <DownloadButtons onDownload={(format) => downloadReport(code, params, format)} /> : undefined
        }
      />
      {report.isLoading && !shown ? (
        <LoadingPlaceholder label="Loading the report" lines={8} />
      ) : !shown ? (
        <ErrorState error={report.error} title="We could not load this report" onRetry={() => void report.refetch()} />
      ) : (
        <div className="row g-4">
          {shown.filters.length > 0 && (
            <div className="col-12">
              <SectionCard title="Filters">
                <Filters filters={shown.filters} applied={shown.appliedFilters} params={params} onChange={setParam} />
                {fieldErrors.length > 0 && (
                  <div className="alert alert-danger mb-0 mt-3" role="alert">
                    <ul className="mb-0">
                      {fieldErrors.map((message) => (
                        <li key={message}>{message}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </SectionCard>
            </div>
          )}
          {error && fieldErrors.length === 0 ? (
            <div className="col-12">
              <ErrorState error={report.error} title="We could not load this report" onRetry={() => void report.refetch()} />
            </div>
          ) : (
            !error && (
              <>
                {shown.chart && shown.rows.length > 0 && (
                  <div className="col-12">
                    <SectionCard title="Chart">
                      <ReportChart report={shown} />
                    </SectionCard>
                  </div>
                )}
                <div className="col-12">
                  <SectionCard title="Table" description={report.isFetching ? 'Updating the figures.' : undefined}>
                    <ReportTable report={shown} />
                  </SectionCard>
                </div>
              </>
            )
          )}
        </div>
      )}
    </>
  );
}

interface FiltersProps {
  filters: ReportFilterDefDto[];
  applied: Record<string, string>;
  params: ReturnType<typeof paramsFrom>;
  onChange: (key: string, value: string) => void;
}

function Filters({ filters, applied, params, onChange }: FiltersProps) {
  // A date is sent once it is complete (or cleared); partly typed text stays in the box.
  const onDate = (key: 'from' | 'to') => (value: string) => {
    if (value === '' || isIsoDate(value)) onChange(key, value);
  };

  return (
    <div className="row g-3">
      {filters.map((filter) =>
        filter.type === 'dateRange' ? (
          <div key={filter.key} className="col-12 col-lg-6">
            <div className="row g-3">
              <div className="col-6">
                <DateField label="From" value={params.from ?? applied.from ?? ''} onChange={onDate('from')} />
              </div>
              <div className="col-6">
                <DateField label="To" value={params.to ?? applied.to ?? ''} onChange={onDate('to')} />
              </div>
            </div>
          </div>
        ) : (
          <div key={filter.key} className="col-12 col-sm-6 col-lg-3">
            <FilterSelect
              filter={filter}
              value={params[filter.key as keyof typeof params] ?? applied[filter.key] ?? ''}
              onChange={(value) => onChange(filter.key, value)}
            />
          </div>
        ),
      )}
    </div>
  );
}

function FilterSelect({ filter, value, onChange }: { filter: ReportFilterDefDto; value: string; onChange: (value: string) => void }) {
  const id = useId();
  const allLabel = ALL_LABELS[filter.key];
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label fw-semibold">
        {filter.label}
      </label>
      <select id={id} className="form-select" value={value} onChange={(event) => onChange(event.target.value)}>
        {allLabel && <option value="">{allLabel}</option>}
        {(filter.options ?? []).map((option) => (
          <option key={option.code} value={option.code}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
