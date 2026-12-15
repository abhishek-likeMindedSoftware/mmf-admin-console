import { ErrorState, LoadingPlaceholder, type ProfileTemplateDetailDto, SectionCard } from '@mmf/shared';
import { useProfileTemplateHistoryQuery } from '@/api/profileTemplatesApi';
import { AuditTable } from '@/components/AuditTable';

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
      ) : history.error || !history.data ? (
        <ErrorState error={history.error} onRetry={() => void history.refetch()} />
      ) : (
        <AuditTable entries={history.data} caption="Change history" names={names} />
      )}
    </SectionCard>
  );
}
