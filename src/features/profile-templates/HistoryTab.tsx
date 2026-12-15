import {
  DateText,
  EmptyState,
  ErrorState,
  humanize,
  LoadingPlaceholder,
  type ProfileTemplateDetailDto,
  SectionCard,
} from '@mmf/shared';
import { useProfileTemplateHistoryQuery } from '@/api/profileTemplatesApi';

const MAX_VALUE = 120;

const short = (value: string | null) =>
  value === null ? (
    <span className="text-secondary">empty</span>
  ) : value.length > MAX_VALUE ? (
    `${value.slice(0, MAX_VALUE)}…`
  ) : (
    value
  );

/** The History tab: every change to this template's versions and to the sections and questions it places. */
export function HistoryTab({ template }: { template: ProfileTemplateDetailDto }) {
  const history = useProfileTemplateHistoryQuery(template.id);
  const names = new Map<string, string>([
    ...template.library.sections.map((item) => [item.id, item.title] as const),
    ...template.library.questions.map((item) => [item.id, item.label] as const),
  ]);

  return (
    <SectionCard
      title="History"
      description="Changes to every version of this template, and to the sections and questions it uses. Newest first."
    >
      {history.isLoading ? (
        <LoadingPlaceholder label="Loading the history" lines={5} />
      ) : history.error ? (
        <ErrorState error={history.error} onRetry={() => void history.refetch()} />
      ) : !history.data || history.data.length === 0 ? (
        <EmptyState title="No changes recorded yet" icon="bi-clock-history" />
      ) : (
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <caption className="visually-hidden">Change history</caption>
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
              {history.data.map((entry) => (
                <tr key={entry.id}>
                  <td className="small text-nowrap">
                    <DateText value={entry.occurredAt} />
                  </td>
                  <td>{entry.actorId}</td>
                  <td>
                    <span className="d-block">{humanize(entry.action.split('.').pop() ?? entry.action)}</span>
                    <span className="d-block small text-secondary">
                      {humanize(entry.entityName)}
                      {names.has(entry.entityId) && `: ${names.get(entry.entityId) ?? ''}`}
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
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}
