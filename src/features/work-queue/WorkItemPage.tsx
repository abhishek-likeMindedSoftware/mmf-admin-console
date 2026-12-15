import {
  DateText,
  ErrorState,
  FormAlert,
  LoadingPlaceholder,
  PageHeader,
  PriorityBadge,
  SectionCard,
  StatusBadge,
  type LinkAttemptDto,
  type OfferFileRecordDto,
  type WorkItemDetailDto,
  formatDate,
  useErrorMessage,
} from '@mmf/shared';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useAssignWorkItemsMutation, useUnlockStudentMutation, useWorkItemQuery } from '@/api/workQueueApi';
import { paths } from '@/app/paths';
import { AuditTable } from '@/components/AuditTable';
import { ReasonOffcanvas } from '@/components/ReasonOffcanvas';
import { FixRecordOffcanvas } from '@/features/offer-files/FixRecordOffcanvas';
import { LinkOffcanvas } from './LinkOffcanvas';
import { ResolveOffcanvas } from './ResolveOffcanvas';
import { WORK_ITEM_TYPE_LABELS, findAction } from './workQueue';

type Panel = 'resolve' | 'unlock' | 'link' | 'fix';

/** `/work-queue/:id` One work item (DHE_CONSOLE_PLAN.md section 11, C3): the record it is about and what to do. */
export function WorkItemPage() {
  const { id = '' } = useParams();
  const item = useWorkItemQuery(id);

  if (item.isLoading) return <LoadingPlaceholder label="Loading the work item" lines={8} />;
  if (item.error || !item.data) return <ErrorState error={item.error} onRetry={() => void item.refetch()} />;
  return <WorkItem item={item.data} />;
}

function WorkItem({ item }: { item: WorkItemDetailDto }) {
  const messageFor = useErrorMessage();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [assign, assigned] = useAssignWorkItemsMutation();
  const [unlock, unlocked] = useUnlockStudentMutation();
  const close = () => setPanel(null);
  const attempts = item.related?.kind === 'LinkAttempts' ? item.related.attempts : [];
  const record = item.related?.kind === 'OfferFileRecord' ? item.related : null;
  const latestAttempt = attempts[0] ?? null;

  const button = (name: string, label: string, onClick: () => void, style = 'btn-outline-primary') => {
    const state = findAction(item.actions, name);
    if (!state) return null;
    return (
      <button
        type="button"
        className={`btn ${style}`}
        disabled={!state.allowed}
        title={state.allowed ? undefined : (state.reason ?? undefined)}
        onClick={onClick}
      >
        {label}
      </button>
    );
  };

  return (
    <>
      <PageHeader
        title={`${item.number}: ${WORK_ITEM_TYPE_LABELS[item.type]}`}
        subtitle={
          <span className="d-flex flex-wrap align-items-center gap-2">
            <StatusBadge status={item.status} />
            <PriorityBadge priority={item.priority} />
            <span>Due {formatDate(item.dueDate)}</span>
            {item.isOverdue && <StatusBadge status="Overdue" />}
            <span className="text-secondary">
              {item.assignedTo ? `Assigned to ${item.assignedTo.displayName}` : 'Unassigned'}
            </span>
          </span>
        }
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Work Queue', to: paths.workQueue },
          { label: item.number },
        ]}
        actions={
          <div className="d-flex flex-wrap gap-2">
            {button('AssignToMe', 'Assign to me', () => void assign({ ids: [item.id], assignToUserId: null }))}
            {button('Resolve', 'Resolve', () => setPanel('resolve'), 'btn-primary')}
          </div>
        }
      />
      <FormAlert message={assigned.error ? messageFor(assigned.error) : undefined} />

      <div className="row g-4">
        <div className="col-12 col-xl-8 d-flex flex-column gap-4">
          <SectionCard title="What happened">
            <p className="mb-0">{item.summary}</p>
            {item.status === 'Resolved' && (
              <div className="alert alert-success mb-0">
                <p className="fw-semibold mb-1">
                  Resolved {item.resolvedAt && <DateText value={item.resolvedAt} />}
                  {item.resolvedBy && ` by ${item.resolvedBy}`}
                </p>
                <p className="mb-0">{item.resolutionNote}</p>
              </div>
            )}
          </SectionCard>

          {item.related?.kind === 'LinkAttempts' && (
            <SectionCard
              title="Sign-in attempts"
              description="Every attempt this account made to find and confirm a record, newest first. Answers to identity questions are never stored."
              headerActions={
                <div className="d-flex flex-wrap gap-2">
                  {item.student && button('Unlock', 'Unlock', () => setPanel('unlock'))}
                  {latestAttempt && button('LinkToStudent', 'Link to a record', () => setPanel('link'))}
                  {findAction(item.actions, 'SearchStudents') && latestAttempt && (
                    <Link
                      className="btn btn-outline-secondary"
                      to={`${paths.students}?${new URLSearchParams({
                        q: latestAttempt.enteredLastName ?? '',
                      }).toString()}`}
                    >
                      Search students
                    </Link>
                  )}
                </div>
              }
            >
              <AttemptsTable attempts={attempts} />
            </SectionCard>
          )}

          {record && (
            <SectionCard
              title={`Offer file version ${String(record.fileVersion)}, row ${String(record.record.rowNumber)}`}
              description="The first row of the file that still has errors."
              headerActions={
                <div className="d-flex flex-wrap gap-2">
                  {button('Fix', 'Fix row', () => setPanel('fix'))}
                  <Link className="btn btn-outline-secondary" to={paths.offerFile(record.offerFileId, 'errors')}>
                    All rows with errors
                  </Link>
                </div>
              }
            >
              <RecordSummary record={record.record} />
            </SectionCard>
          )}

          <SectionCard title="History" description="Every change to this item. Newest first.">
            <AuditTable entries={item.history} caption="Work item history" />
          </SectionCard>
        </div>

        <div className="col-12 col-xl-4">
          <SectionCard title="Student">
            {item.studentSummary ? (
              <>
                <p className="h6 mb-1">{item.studentSummary.displayName}</p>
                <dl className="row small mb-0">
                  <dt className="col-6">SASID ending</dt>
                  <dd className="col-6">{item.studentSummary.sasidLast4}</dd>
                  <dt className="col-6">High school</dt>
                  <dd className="col-6">{item.studentSummary.highSchool}</dd>
                  <dt className="col-6">Class year</dt>
                  <dd className="col-6">{item.studentSummary.classYear}</dd>
                  <dt className="col-6">Link status</dt>
                  <dd className="col-6">
                    <StatusBadge status={item.studentSummary.linkStatus} />
                  </dd>
                  <dt className="col-6">Under 18</dt>
                  <dd className="col-6">{item.studentSummary.isUnder18 ? 'Yes' : 'No'}</dd>
                  <dt className="col-6">Offers</dt>
                  <dd className="col-6">{item.studentSummary.offerCount}</dd>
                  <dt className="col-6">Claim</dt>
                  <dd className="col-6">
                    {item.studentSummary.claim ? (
                      <StatusBadge status={item.studentSummary.claim.status} />
                    ) : (
                      <span className="text-secondary">None</span>
                    )}
                  </dd>
                </dl>
                <Link className="btn btn-outline-primary btn-sm mt-3" to={`${paths.students}/${item.studentSummary.id}`}>
                  Open the student
                </Link>
              </>
            ) : (
              <p className="text-secondary mb-0">
                No student record is attached yet. Find the record and link it to the account.
              </p>
            )}
          </SectionCard>
        </div>
      </div>

      {panel === 'resolve' && <ResolveOffcanvas item={item} onClose={close} />}
      {panel === 'unlock' && item.student && (
        <ReasonOffcanvas
          title={`Unlock ${item.student.displayName}`}
          confirmLabel="Unlock"
          busy={unlocked.isLoading}
          error={unlocked.error ? messageFor(unlocked.error) : undefined}
          onClose={close}
          onConfirm={(reason) => {
            const studentId = item.student?.studentId;
            if (!studentId) return;
            void unlock({ id: studentId, body: { reason } }).then((response) => {
              if (!('error' in response)) close();
            });
          }}
        >
          <p>
            The student gets three new sets of identity questions and an in-app message. Check who they are before you
            unlock.
          </p>
        </ReasonOffcanvas>
      )}
      {panel === 'link' && latestAttempt && (
        <LinkOffcanvas
          linkAttemptId={latestAttempt.id}
          accountEmail={latestAttempt.accountEmail}
          student={item.student}
          onClose={close}
        />
      )}
      {panel === 'fix' && record && (
        <FixRecordOffcanvas offerFileId={record.offerFileId} record={record.record} onClose={close} />
      )}
    </>
  );
}

function AttemptsTable({ attempts }: { attempts: LinkAttemptDto[] }) {
  if (attempts.length === 0) return <p className="text-secondary mb-0">No attempts recorded.</p>;
  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0">
        <caption className="visually-hidden">Sign-in attempts</caption>
        <thead>
          <tr>
            <th scope="col">When</th>
            <th scope="col">Step</th>
            <th scope="col">Entered</th>
            <th scope="col">Record found</th>
            <th scope="col">Result</th>
          </tr>
        </thead>
        <tbody>
          {attempts.map((attempt) => (
            <tr key={attempt.id}>
              <td className="small text-nowrap">
                <DateText value={attempt.occurredAt} />
                <span className="d-block text-secondary">{attempt.accountEmail}</span>
              </td>
              <td>{attempt.step === 'FindRecord' ? 'Find record' : 'Identity questions'}</td>
              <td className="small">
                {attempt.step === 'FindRecord' ? (
                  <>
                    {[attempt.enteredFirstName, attempt.enteredLastName].filter(Boolean).join(' ')}
                    {attempt.enteredDateOfBirth && (
                      <span className="d-block text-secondary">Born {formatDate(attempt.enteredDateOfBirth)}</span>
                    )}
                  </>
                ) : (
                  <span className="text-secondary">
                    {attempt.questionCodesAsked.length > 0
                      ? `${String(attempt.questionCodesAsked.length)} questions`
                      : 'None'}
                  </span>
                )}
              </td>
              <td className="small">
                {attempt.candidate ? (
                  <>
                    {attempt.candidate.displayName}
                    <span className="d-block text-secondary">SASID ending {attempt.candidate.sasidLast4}</span>
                  </>
                ) : (
                  <span className="text-secondary">None</span>
                )}
              </td>
              <td>
                <StatusBadge status={attempt.result} />
                {attempt.failedSetCount > 0 && (
                  <span className="d-block small text-secondary">{attempt.failedSetCount} failed sets</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RecordSummary({ record }: { record: OfferFileRecordDto }) {
  return (
    <>
      <dl className="row small mb-2">
        <dt className="col-4">Status</dt>
        <dd className="col-8">
          <StatusBadge status={record.status} />
        </dd>
        <dt className="col-4">SASID</dt>
        <dd className="col-8">{record.sasid ?? <span className="text-secondary">Blank</span>}</dd>
        <dt className="col-4">Student</dt>
        <dd className="col-8">{record.studentName ?? <span className="text-secondary">No match</span>}</dd>
        <dt className="col-4">College and program</dt>
        <dd className="col-8">{[record.institutionCode, record.programCode].filter(Boolean).join(' · ') || 'Blank'}</dd>
      </dl>
      {record.errorMessages.length > 0 && (
        <ul className="text-danger small mb-0">
          {record.errorMessages.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </>
  );
}
