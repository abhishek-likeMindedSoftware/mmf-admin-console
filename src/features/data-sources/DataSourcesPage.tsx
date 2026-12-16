import { DateText, ErrorState, LoadingPlaceholder, PageHeader, SectionCard, StatusBadge } from '@mmf/shared';
import { Link } from 'react-router';
import { useDataSourcesQuery } from '@/api/dataSourcesApi';
import { paths } from '@/app/paths';
import { DIRECTION_LABELS, SOURCE_TYPE_LABELS } from './dataSources';

const TITLE = 'Data Sources';

/** `/data-sources` (DHE_CONSOLE_PLAN.md section 11, "Data", C7): the feeds in and out of MyMassFuture, with their last run. */
export function DataSourcesPage() {
  const sources = useDataSourcesQuery();

  return (
    <>
      <PageHeader
        title={TITLE}
        subtitle="The files and connections that bring student and offer data in and send claims out."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: TITLE }]}
      />
      {sources.isLoading ? (
        <LoadingPlaceholder label="Loading the data sources" lines={4} />
      ) : !sources.data ? (
        <ErrorState error={sources.error} onRetry={() => void sources.refetch()} />
      ) : (
        <div className="row g-4">
          <div className="col-12">
            <SectionCard title="Sources">
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <caption className="visually-hidden">Data sources</caption>
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Direction</th>
                      <th scope="col">Type</th>
                      <th scope="col">Schedule</th>
                      <th scope="col">Last run</th>
                      <th scope="col">Last status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sources.data.map((source) => (
                      <tr key={source.id}>
                        <th scope="row" className="fw-semibold">
                          <Link to={paths.dataSource(source.id)}>{source.name}</Link>
                          {!source.isActive && (
                            <span className="ms-2">
                              <StatusBadge status="Inactive" label="Turned off" />
                            </span>
                          )}
                        </th>
                        <td>{DIRECTION_LABELS[source.direction]}</td>
                        <td>{SOURCE_TYPE_LABELS[source.sourceType]}</td>
                        <td>{source.schedule ?? <span className="text-secondary">None</span>}</td>
                        <td>{source.lastRunAt ? <DateText value={source.lastRunAt} /> : <span className="text-secondary">Never</span>}</td>
                        <td>{source.lastRunStatus ? <StatusBadge status={source.lastRunStatus} /> : null}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>
          </div>
        </div>
      )}
    </>
  );
}
