import { type AuditEntryDto, DateText, EmptyState, humanize } from '@mmf/shared';

const MAX_VALUE = 120;

const short = (value: string | null) =>
  value === null ? (
    <span className="text-secondary">empty</span>
  ) : value.length > MAX_VALUE ? (
    `${value.slice(0, MAX_VALUE)}…`
  ) : (
    value
  );

export interface AuditTableProps {
  entries: AuditEntryDto[];
  caption: string;
  /** Names to show beside an entity, by entity id (for example the section and question titles of a template). */
  names?: ReadonlyMap<string, string>;
}

/** Audit log rows as a table (who, what, the change and the reason), newest first as the API sends them. */
export function AuditTable({ entries, caption, names }: AuditTableProps) {
  if (entries.length === 0) return <EmptyState title="No changes recorded yet" icon="bi-clock-history" />;
  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0">
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">When</th>
            <th scope="col">Who</th>
            <th scope="col">What</th>
            <th scope="col">Change</th>
            <th scope="col">Reason</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => {
            const name = names?.get(entry.entityId);
            return (
              <tr key={entry.id}>
                <td className="small text-nowrap">
                  <DateText value={entry.occurredAt} />
                </td>
                <td>{entry.actorId}</td>
                <td>
                  <span className="d-block">{humanize(entry.action.split('.').pop() ?? entry.action)}</span>
                  <span className="d-block small text-secondary">
                    {humanize(entry.entityName)}
                    {name && `: ${name}`}
                  </span>
                </td>
                <td className="small">
                  {entry.fieldName ? (
                    <>
                      <span className="fw-semibold">{humanize(entry.fieldName)}</span>: {short(entry.oldValue)} to{' '}
                      {short(entry.newValue)}
                    </>
                  ) : (
                    <span className="text-secondary">None</span>
                  )}
                </td>
                <td className="small">{entry.reason ?? <span className="text-secondary">None</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
