import { EmptyState, ErrorState, formatDateTime, LoadingPlaceholder, PageHeader, SectionCard } from '@mmf/shared';
import { Link } from 'react-router';
import { useReportsQuery } from '@/api/reportsApi';
import { paths } from '@/app/paths';
import { REPORT_ICONS } from './reports';

/**
 * `/reports` (DHE_CONSOLE_PLAN.md section 8.3 "Reports", C10): the standard reports the caller may run. DHE staff see all six;
 * a college user sees the three college reports, for their own college.
 */
export function ReportsPage() {
  const reports = useReportsQuery();
  const standard = reports.data?.standard ?? [];
  const saved = reports.data?.saved ?? [];

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Program figures with filters, a chart and a table. Download any report as CSV or Excel."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Reports' }]}
        actions={
          <Link to={paths.reportBuilder} className="btn btn-primary">
            <i className="bi bi-tools me-2" aria-hidden="true" />
            Build a report
          </Link>
        }
      />
      {reports.isLoading ? (
        <LoadingPlaceholder label="Loading the reports" lines={6} />
      ) : reports.error ? (
        <ErrorState error={reports.error} title="We could not load the reports" onRetry={() => void reports.refetch()} />
      ) : standard.length === 0 ? (
        <EmptyState title="No reports are available to you" icon="bi-bar-chart" />
      ) : (
        <div className="row g-4">
          <div className="col-12">
            <SectionCard title="Standard reports">
              <ul className="row g-3 list-unstyled mb-0">
                {standard.map((report) => (
                  <li key={report.code} className="col-12 col-md-6 col-xl-4">
                    <Link
                      to={paths.report(report.code)}
                      className="card h-100 text-decoration-none text-body p-3 d-flex flex-row gap-3 align-items-start"
                    >
                      <i className={`bi ${REPORT_ICONS[report.code]} fs-3 text-primary`} aria-hidden="true" />
                      <span>
                        <span className="d-block fw-semibold text-primary mb-1">{report.name}</span>
                        <span className="d-block small">{report.description}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </SectionCard>
          </div>
          <div className="col-12">
            <SectionCard title="Saved reports" description="Report builder reports you saved, and those shared with your role.">
              {saved.length === 0 ? (
                <EmptyState title="No saved reports yet" icon="bi-bookmark" />
              ) : (
                <ul className="list-group list-group-flush">
                  {saved.map((report) => (
                    <li key={report.id} className="list-group-item px-0 d-flex flex-wrap justify-content-between gap-2">
                      <Link to={paths.savedReport(report.id)} className="fw-semibold">
                        {report.name}
                      </Link>
                      <span className="small text-secondary">
                        {report.dataset} · {report.canEdit ? 'Yours' : `Shared by ${report.owner.displayName}`} · Changed{' '}
                        {formatDateTime(report.updatedAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
        </div>
      )}
    </>
  );
}
