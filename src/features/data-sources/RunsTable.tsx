import { type DataSourceRunDto, DateText, EmptyState, formatNumber, StatusBadge } from '@mmf/shared';

/** The runs of a data source, newest first, with their record counts and message. */
export function RunsTable({ runs, sourceName }: { runs: DataSourceRunDto[]; sourceName: string }) {
  if (runs.length === 0) {
    return <EmptyState icon="bi-clock-history" title="No runs yet" description="Runs show here once this source has run." />;
  }

  return (
    <div className="table-responsive">
      <table className="table table-sm align-middle mb-0">
        <caption className="visually-hidden">Runs of {sourceName}, newest first</caption>
        <thead>
          <tr>
            <th scope="col">Started</th>
            <th scope="col">Ended</th>
            <th scope="col">Status</th>
            <th scope="col" className="text-end">
              Read
            </th>
            <th scope="col" className="text-end">
              Loaded
            </th>
            <th scope="col" className="text-end">
              Failed
            </th>
            <th scope="col">Message</th>
            <th scope="col">Started by</th>
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => (
            <tr key={run.id}>
              <td>
                <DateText value={run.startedAt} />
              </td>
              <td>{run.endedAt ? <DateText value={run.endedAt} /> : <span className="text-secondary">Not ended</span>}</td>
              <td>
                <StatusBadge status={run.status === 'Running' ? 'InProgress' : run.status} label={run.status} />
              </td>
              <td className="text-end tabular-nums">{formatNumber(run.recordsRead)}</td>
              <td className="text-end tabular-nums">{formatNumber(run.recordsLoaded)}</td>
              <td className="text-end tabular-nums">{formatNumber(run.recordsFailed)}</td>
              <td className="small">{run.message}</td>
              <td>{run.triggeredBy ?? 'Schedule'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
