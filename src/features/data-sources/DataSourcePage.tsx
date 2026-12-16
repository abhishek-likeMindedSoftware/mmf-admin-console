import {
  type DataSourceDetailDto,
  DateText,
  ErrorState,
  FormAlert,
  formatNumber,
  LoadingPlaceholder,
  PageHeader,
  SectionCard,
  StatusBadge,
  useErrorMessage,
} from '@mmf/shared';
import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useDataSourceQuery, useRunDataSourceMutation } from '@/api/dataSourcesApi';
import { type DataSourceTab, paths } from '@/app/paths';
import { ConfirmOffcanvas } from '@/components/ConfirmOffcanvas';
import { DIRECTION_LABELS, RUN_NOW, SOURCE_TYPE_LABELS } from './dataSources';
import { MappingsEditor } from './MappingsEditor';
import { RunsTable } from './RunsTable';

const tabs: { value: DataSourceTab; label: string }[] = [
  { value: 'runs', label: 'Runs' },
  { value: 'mappings', label: 'Field mappings' },
];

const isTab = (value: string | undefined): value is DataSourceTab => tabs.some((tab) => tab.value === value);

/** `/data-sources/:id/:tab?` One data source with its runs and field mappings, and Run now (DHE_CONSOLE_PLAN.md section 11, C7). */
export function DataSourcePage() {
  const { id = '', tab } = useParams();
  const source = useDataSourceQuery(id);

  if (tab !== undefined && !isTab(tab)) return <Navigate to={paths.dataSource(id)} replace />;
  if (source.isLoading) return <LoadingPlaceholder label="Loading the data source" lines={8} />;
  if (source.error || !source.data) return <ErrorState error={source.error} onRetry={() => void source.refetch()} />;
  return <DataSource source={source.data} tab={tab ?? 'runs'} />;
}

function DataSource({ source, tab }: { source: DataSourceDetailDto; tab: DataSourceTab }) {
  const messageFor = useErrorMessage();
  const [run, running] = useRunDataSourceMutation();
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<string>();
  const runNow = source.actions.find((action) => action.action === RUN_NOW);

  const onRun = async () => {
    setNotice(undefined);
    const response = await run(source.id);
    if ('data' in response && response.data) {
      setConfirming(false);
      const result = response.data;
      setNotice(
        `The run finished: ${formatNumber(result.recordsRead)} read, ${formatNumber(result.recordsLoaded)} loaded, ` +
          `${formatNumber(result.recordsFailed)} failed.${result.message ? ` ${result.message}` : ''}`,
      );
    }
  };

  return (
    <>
      <PageHeader
        title={source.name}
        subtitle={
          <span className="d-flex flex-wrap align-items-center gap-2">
            <span>
              {DIRECTION_LABELS[source.direction]}, {SOURCE_TYPE_LABELS[source.sourceType]}
              {source.schedule ? `, ${source.schedule}` : ''}
            </span>
            {!source.isActive && <StatusBadge status="Inactive" label="Turned off" />}
            {source.lastRunStatus && <StatusBadge status={source.lastRunStatus} label={`Last run ${source.lastRunStatus.toLowerCase()}`} />}
          </span>
        }
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Data Sources', to: paths.dataSources },
          { label: source.name },
        ]}
        actions={
          runNow ? (
            <div className="d-flex flex-column align-items-end gap-1">
              <button
                type="button"
                className="btn btn-primary"
                disabled={!runNow.allowed || running.isLoading}
                aria-describedby={runNow.allowed ? undefined : 'run-now-reason'}
                onClick={() => setConfirming(true)}
              >
                <i className="bi bi-play-fill me-1" aria-hidden="true" />
                Run now
              </button>
              {!runNow.allowed && runNow.reason && (
                <span id="run-now-reason" className="small text-secondary">
                  {runNow.reason}
                </span>
              )}
            </div>
          ) : undefined
        }
      />
      <FormAlert tone="info" message={notice} />

      <nav aria-label="Data source" className="mb-4">
        <ul className="nav nav-tabs">
          {tabs.map((item) => (
            <li key={item.value} className="nav-item">
              <Link
                to={paths.dataSource(source.id, item.value)}
                className={`nav-link ${tab === item.value ? 'active' : ''}`}
                aria-current={tab === item.value ? 'page' : undefined}
              >
                {item.label}
                <span className="badge text-bg-light border ms-2">
                  {formatNumber(item.value === 'runs' ? source.runs.length : source.mappings.length)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="row g-4">
        <div className="col-12">
          {tab === 'runs' ? (
            <SectionCard
              title="Runs"
              description={
                <>
                  The latest runs, newest first.
                  {source.lastRunAt && (
                    <>
                      {' '}
                      Last run <DateText value={source.lastRunAt} />.
                    </>
                  )}
                </>
              }
            >
              <RunsTable runs={source.runs} sourceName={source.name} />
            </SectionCard>
          ) : (
            <MappingsEditor source={source} />
          )}
        </div>
      </div>

      {confirming && (
        <ConfirmOffcanvas
          title={`Run ${source.name} now`}
          confirmLabel="Run now"
          busy={running.isLoading}
          error={running.error ? messageFor(running.error) : undefined}
          onConfirm={() => void onRun()}
          onClose={() => setConfirming(false)}
        >
          <p className="mb-0">
            The source runs now instead of waiting for its schedule. The run is added to the list with its counts when it
            finishes.
          </p>
        </ConfirmOffcanvas>
      )}
    </>
  );
}
