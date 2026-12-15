import {
  type AuditEntryDto,
  DateText,
  EditOffcanvas,
  EmptyState,
  ErrorState,
  LoadingPlaceholder,
  PageHeader,
  SectionCard,
  StatusBadge,
  useErrorMessage,
} from '@mmf/shared';
import { useEffect, useState } from 'react';
import {
  type ClaimFieldType,
  type ClaimForm,
  type ClaimFormQuestion,
  type ClaimFormVersion,
  type SaveClaimQuestion,
  useAddClaimQuestionMutation,
  useClaimFormHistoryQuery,
  useClaimFormQuery,
  useClaimFormsQuery,
  useCustomizeClaimFormMutation,
  useDiscardClaimDraftMutation,
  usePublishClaimFormMutation,
  useRemoveClaimQuestionMutation,
  useResetClaimFormMutation,
  useUpdateClaimQuestionMutation,
} from '@/api/claimFormsApi';
import { ReasonOffcanvas } from '@/components/ReasonOffcanvas';

const typeLabels: Record<string, string> = {
  ShortText: 'Short answer',
  LongText: 'Long answer',
  YesNo: 'Yes or no',
  SingleChoice: 'Pick one',
  MultiChoice: 'Pick any',
  Number: 'Number',
  Date: 'Date',
  Email: 'Email',
  Phone: 'Phone',
  Toggle: 'On or off',
};
const addable: ClaimFieldType[] = ['ShortText', 'LongText', 'YesNo', 'Number', 'Date', 'Email', 'Phone'];

type Panel =
  | { kind: 'add' }
  | { kind: 'edit'; question: ClaimFormQuestion }
  | { kind: 'publish' }
  | { kind: 'reset' }
  | null;

/**
 * Our claim questions: the extra questions a college asks when a student claims a spot. Every college uses the DHE standard
 * form until it changes something; the first change makes its own copy. DHE and the college edit the same form, no approval,
 * and every change is kept in the history below.
 */
export function ClaimFormsPage() {
  const colleges = useClaimFormsQuery();
  const [picked, setPicked] = useState<string | null>(null);
  const institutionId = picked ?? colleges.data?.[0]?.institutionId ?? null;
  const form = useClaimFormQuery(institutionId ?? '', { skip: !institutionId });
  const history = useClaimFormHistoryQuery(institutionId ?? '', { skip: !institutionId });
  const [panel, setPanel] = useState<Panel>(null);
  const messageFor = useErrorMessage();

  const [customize, customizing] = useCustomizeClaimFormMutation();
  const [discard, discarding] = useDiscardClaimDraftMutation();
  const [remove, removing] = useRemoveClaimQuestionMutation();

  useEffect(() => setPanel(null), [institutionId]);

  if (colleges.isLoading) return <><PageHeader title="Our Claim Questions" /><LoadingPlaceholder label="Loading colleges" lines={4} /></>;
  if (colleges.error || !colleges.data) return <><PageHeader title="Our Claim Questions" /><ErrorState error={colleges.error} onRetry={() => void colleges.refetch()} /></>;

  const data = form.data;
  const draft = data?.draft ?? null;
  const shown = draft ?? data?.published ?? null;
  const showPicker = colleges.data.length > 1;
  const actionError = customizing.error ?? discarding.error ?? removing.error;

  return (
    <>
      <PageHeader
        title="Our Claim Questions"
        subtitle="The extra questions a student answers when claiming a spot. Every college uses the DHE standard questions until it changes something."
      />

      {showPicker && (
        <div className="mb-3" style={{ maxWidth: 420 }}>
          <label htmlFor="claim-college" className="form-label fw-semibold">College</label>
          <select id="claim-college" className="form-select" value={institutionId ?? ''} onChange={(e) => setPicked(e.target.value)}>
            {colleges.data.map((c) => (
              <option key={c.institutionId} value={c.institutionId}>
                {c.name}{c.usesStandardForm ? '' : ' (own form)'}{c.hasDraft ? ' (draft open)' : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      {form.isLoading && <LoadingPlaceholder label="Loading the form" lines={5} />}
      {form.error && <ErrorState error={form.error} onRetry={() => void form.refetch()} />}
      {actionError && <div role="alert" className="alert alert-danger">{messageFor(actionError)}</div>}

      {data && shown && institutionId && (
        <div className="row g-4">
          <div className="col-12">
            <SectionCard
              title={draft ? `Draft ${draft.version}: not live yet` : data.usesStandardForm ? "Using DHE's standard form" : `${data.institutionName}'s own form`}
              description={describe(data, draft)}
              headerActions={<Actions data={data} onPanel={setPanel} onCustomize={() => void customize(institutionId)} onDiscard={() => void discard(institutionId)} busy={customizing.isLoading || discarding.isLoading} />}
            >
              <QuestionTable
                version={shown}
                editable={data.canEdit && !!draft}
                onEdit={(question) => setPanel({ kind: 'edit', question })}
                onRemove={(question) => void remove({ institutionId, questionId: question.questionId, baseVersion: draft?.version ?? null })}
              />
              {!draft && data.canEdit && (
                <p className="text-secondary small mt-3 mb-0">
                  To change these questions, choose <strong>Customize</strong>. Your changes stay in a draft until you publish them, and students already
                  in a claim keep the version they started with.
                </p>
              )}
            </SectionCard>
          </div>

          <div className="col-12">
            <SectionCard title="Who changed what" description="Every change by DHE or the college, newest first, with the before and after.">
              {history.isLoading ? <LoadingPlaceholder label="Loading history" /> : <HistoryTable entries={history.data ?? []} />}
            </SectionCard>
          </div>
        </div>
      )}

      {panel?.kind === 'add' && institutionId && <QuestionPanel institutionId={institutionId} draft={draft} question={null} onClose={() => setPanel(null)} />}
      {panel?.kind === 'edit' && institutionId && <QuestionPanel institutionId={institutionId} draft={draft} question={panel.question} onClose={() => setPanel(null)} />}
      {panel?.kind === 'publish' && institutionId && draft && <PublishPanel institutionId={institutionId} draft={draft} onClose={() => setPanel(null)} />}
      {panel?.kind === 'reset' && institutionId && <ResetPanel institutionId={institutionId} name={data?.institutionName ?? ''} onClose={() => setPanel(null)} />}
    </>
  );
}

function describe(data: ClaimForm, draft: ClaimFormVersion | null) {
  if (draft) return 'This draft is only seen by you. Publish it to use it for new claims.';
  if (data.usesStandardForm) return `${data.institutionName} follows the DHE standard form. It stays that way until a change is published.`;
  return data.published?.publishedAt ? <>Published version {data.published.version}, <DateText value={data.published.publishedAt} />.</> : null;
}

function Actions({ data, onPanel, onCustomize, onDiscard, busy }: {
  data: ClaimForm; onPanel: (p: Panel) => void; onCustomize: () => void; onDiscard: () => void; busy: boolean;
}) {
  if (!data.canEdit) return <span className="text-secondary small">You can look but not change this form.</span>;
  if (!data.draft) {
    return (
      <div className="d-flex gap-2 flex-wrap">
        <button type="button" className="btn btn-primary" onClick={onCustomize} disabled={busy}>Customize</button>
        {!data.usesStandardForm && <button type="button" className="btn btn-outline-secondary" onClick={() => onPanel({ kind: 'reset' })}>Reset to DHE standard</button>}
      </div>
    );
  }
  return (
    <div className="d-flex gap-2 flex-wrap">
      <button type="button" className="btn btn-outline-primary" onClick={() => onPanel({ kind: 'add' })}>Add a question</button>
      <button type="button" className="btn btn-primary" onClick={() => onPanel({ kind: 'publish' })}>Publish</button>
      <button type="button" className="btn btn-outline-secondary" onClick={onDiscard} disabled={busy}>Discard draft</button>
    </div>
  );
}

function QuestionTable({ version, editable, onEdit, onRemove }: {
  version: ClaimFormVersion; editable: boolean; onEdit: (q: ClaimFormQuestion) => void; onRemove: (q: ClaimFormQuestion) => void;
}) {
  if (version.questions.length === 0) return <EmptyState title="No questions yet" icon="bi-question-circle" />;
  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0">
        <caption className="visually-hidden">Claim questions</caption>
        <thead>
          <tr>
            <th scope="col">Question</th>
            <th scope="col">Answer</th>
            <th scope="col">Required</th>
            <th scope="col">Sent to the college</th>
            <th scope="col">Source</th>
            {editable && <th scope="col"><span className="visually-hidden">Actions</span></th>}
          </tr>
        </thead>
        <tbody>
          {version.questions.map((q) => (
            <tr key={q.questionId} className={q.isActive ? '' : 'text-secondary'}>
              <td>
                <div className={q.isActive ? 'fw-semibold' : 'text-decoration-line-through'}>{q.label}</div>
                {q.helpText && <div className="small text-secondary">{q.helpText}</div>}
                {q.hasShowRule && <div className="small text-secondary">Shown only for some answers</div>}
                {!q.isActive && <div className="small">Hidden from students</div>}
              </td>
              <td>{typeLabels[q.fieldType] ?? q.fieldType}</td>
              <td>{q.isRequired ? 'Required' : 'Optional'}</td>
              <td>{q.includeInDelivery ? 'Yes' : 'No'}</td>
              <td>{q.isShared ? <StatusBadge status="Standard" label="DHE standard" /> : <StatusBadge status="Custom" label="Our own" />}</td>
              {editable && (
                <td className="text-end text-nowrap">
                  <button type="button" className="btn btn-sm btn-outline-primary me-2" onClick={() => onEdit(q)}>Edit</button>
                  {q.isActive && <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => onRemove(q)}>Hide</button>}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Add a question, or change one (wording, required, shown). Changing the wording of a standard question gives this college its own copy. */
function QuestionPanel({ institutionId, draft, question, onClose }: {
  institutionId: string; draft: ClaimFormVersion | null; question: ClaimFormQuestion | null; onClose: () => void;
}) {
  const [add, adding] = useAddClaimQuestionMutation();
  const [update, updating] = useUpdateClaimQuestionMutation();
  const messageFor = useErrorMessage();
  const [label, setLabel] = useState(question?.label ?? '');
  const [helpText, setHelpText] = useState(question?.helpText ?? '');
  const [fieldType, setFieldType] = useState<ClaimFieldType>('ShortText');
  const [isRequired, setRequired] = useState(question?.isRequired ?? false);
  const [includeInDelivery, setDelivery] = useState(question?.includeInDelivery ?? true);
  const [isActive, setActive] = useState(question?.isActive ?? true);
  const error = adding.error ?? updating.error;
  const busy = adding.isLoading || updating.isLoading;

  const save = async () => {
    const body: SaveClaimQuestion = { label, helpText: helpText || null, fieldType, isRequired, includeInDelivery, isActive, baseVersion: draft?.version ?? null };
    const result = question ? await update({ institutionId, questionId: question.questionId, body }) : await add({ institutionId, body });
    if (!('error' in result)) onClose();
  };

  return (
    <EditOffcanvas
      open
      title={question ? 'Change this question' : 'Add a question'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={() => void save()} disabled={busy || label.trim().length < 3}>Save to draft</button>
        </>
      }
    >
      {error && <div role="alert" className="alert alert-danger">{messageFor(error)}</div>}
      {question?.isShared && (
        <p className="alert alert-info small">
          This is a DHE standard question. If you change its wording, your college gets its own copy; the standard question stays as it is for everyone else.
        </p>
      )}
      <div className="mb-3">
        <label htmlFor="cq-label" className="form-label fw-semibold">Question</label>
        <input id="cq-label" className="form-control" value={label} maxLength={200} onChange={(e) => setLabel(e.target.value)} />
      </div>
      <div className="mb-3">
        <label htmlFor="cq-help" className="form-label fw-semibold">Help text (optional)</label>
        <input id="cq-help" className="form-control" value={helpText} maxLength={500} onChange={(e) => setHelpText(e.target.value)} />
      </div>
      {!question && (
        <div className="mb-3">
          <label htmlFor="cq-type" className="form-label fw-semibold">Type of answer</label>
          <select id="cq-type" className="form-select" value={fieldType} onChange={(e) => setFieldType(e.target.value as ClaimFieldType)}>
            {addable.map((t) => <option key={t} value={t}>{typeLabels[t]}</option>)}
          </select>
        </div>
      )}
      <div className="form-check mb-2">
        <input id="cq-required" type="checkbox" className="form-check-input" checked={isRequired} onChange={(e) => setRequired(e.target.checked)} />
        <label htmlFor="cq-required" className="form-check-label">Students must answer</label>
      </div>
      <div className="form-check mb-2">
        <input id="cq-delivery" type="checkbox" className="form-check-input" checked={includeInDelivery} onChange={(e) => setDelivery(e.target.checked)} />
        <label htmlFor="cq-delivery" className="form-check-label">Send the answer to the college with the claim</label>
      </div>
      {question && (
        <div className="form-check">
          <input id="cq-active" type="checkbox" className="form-check-input" checked={isActive} onChange={(e) => setActive(e.target.checked)} />
          <label htmlFor="cq-active" className="form-check-label">Show this question to students</label>
        </div>
      )}
    </EditOffcanvas>
  );
}

function PublishPanel({ institutionId, draft, onClose }: { institutionId: string; draft: ClaimFormVersion; onClose: () => void }) {
  const [publish, state] = usePublishClaimFormMutation();
  const messageFor = useErrorMessage();
  return (
    <ReasonOffcanvas
      title="Publish these questions"
      confirmLabel="Publish"
      busy={state.isLoading}
      error={state.error ? messageFor(state.error) : undefined}
      onClose={onClose}
      onConfirm={async (reason) => {
        const result = await publish({ institutionId, baseVersion: draft.version, body: { reason } });
        if (!('error' in result)) onClose();
      }}
    >
      <p>New claims will use these questions. Students already working on a claim keep the questions they started with.</p>
    </ReasonOffcanvas>
  );
}

function ResetPanel({ institutionId, name, onClose }: { institutionId: string; name: string; onClose: () => void }) {
  const [reset, state] = useResetClaimFormMutation();
  const messageFor = useErrorMessage();
  return (
    <ReasonOffcanvas
      title="Reset to DHE standard"
      confirmLabel="Reset"
      busy={state.isLoading}
      error={state.error ? messageFor(state.error) : undefined}
      onClose={onClose}
      onConfirm={async (reason) => {
        const result = await reset({ institutionId, body: { reason } });
        if (!('error' in result)) onClose();
      }}
    >
      <p>{name} goes back to the DHE standard questions. Its own form and any draft are retired and kept in the history.</p>
    </ReasonOffcanvas>
  );
}

/** One line per action (the API sends one row per changed field), newest first: who, when, why, and the details on request. */
function HistoryTable({ entries }: { entries: AuditEntryDto[] }) {
  if (entries.length === 0) return <EmptyState title="No changes recorded yet" icon="bi-clock-history" />;
  const groups = new Map<string, AuditEntryDto[]>();
  for (const entry of entries) groups.set(entry.correlationId, [...(groups.get(entry.correlationId) ?? []), entry]);
  const who = (id: string) => id.replace(/^(staff|institution|student):/, '').replace('.', ' ').replace(/(^|\s)\w/g, (c) => c.toUpperCase());
  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0">
        <caption className="visually-hidden">Changes to the claim questions</caption>
        <thead>
          <tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">What they did</th><th scope="col">Details</th></tr>
        </thead>
        <tbody>
          {[...groups.values()].map((rows) => {
            const first = rows[0];
            if (!first) return null;
            const changes = rows.filter((r) => r.fieldName);
            return (
              <tr key={first.correlationId}>
                <td className="text-nowrap"><DateText value={first.occurredAt} /></td>
                <td>
                  {who(first.actorId)}
                  <div className="small text-secondary">{first.actorId.startsWith('institution:') ? 'College user' : 'DHE'}</div>
                </td>
                <td>{first.reason ?? 'Changed the claim questions'}</td>
                <td>
                  <details>
                    <summary>{rows.length} {rows.length === 1 ? 'change' : 'changes'}</summary>
                    <ul className="small mb-0 ps-3">
                      {changes.length === 0 && <li>{first.action} {first.entityName}</li>}
                      {changes.map((r) => (
                        <li key={r.id}>{r.entityName}: {r.fieldName}: {r.oldValue ?? 'empty'} to {r.newValue ?? 'empty'}</li>
                      ))}
                    </ul>
                  </details>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
