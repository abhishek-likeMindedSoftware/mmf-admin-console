import {
  type ActionStateDto,
  type ConsoleClaimRowDto,
  type ConsoleGuardianAccessDto,
  DateText,
  DynamicForm,
  EmptyState,
  ErrorState,
  BusyIndicator,
  PageHeader,
  SectionCard,
  type Student360Dto,
  type StudentInvitationSummaryDto,
  type IdentityAnswerKeyDto,
  type StudentProfileTabDto,
  StatusBadge,
  formatDate,
  formatNumber,
  humanize,
  useErrorMessage,
  useToast,
} from '@mmf/shared';
import { useSendInvitationsMutation } from '@/api/invitationsApi';
import { Fragment, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import {
  studentOffersResource,
  useStudentClaimsQuery,
  useStudentGuardiansQuery,
  useStudentHistoryQuery,
  useDeleteStudentMutation,
  useStudentProfileQuery,
} from '@/api/studentsApi';
import {
  useImpersonateMutation,
  usePreviewTokenMutation,
  useResendConfirmationMutation,
  useStudent360Query,
  useStudentLinkingQuery,
  useUnlinkStudentMutation,
  useUnlockStudentMutation,
} from '@/api/workQueueApi';
import { type StudentTab, paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { AuditTable } from '@/components/AuditTable';
import { ConfirmOffcanvas } from '@/components/ConfirmOffcanvas';
import { Pager } from '@/components/Pager';
import { ReasonOffcanvas } from '@/components/ReasonOffcanvas';
import { env } from '@/config/env';
import { DataGrid } from '@/components/grid';
import { NewDocumentRequestOffcanvas } from '@/features/document-requests/NewDocumentRequestOffcanvas';
import { offerColumns, offerKey } from '@/features/offer-files/offerColumns';
import { AttemptsTable } from '@/features/work-queue/AttemptsTable';
import { LinkOffcanvas } from '@/features/work-queue/LinkOffcanvas';
import { EditContactOffcanvas } from './EditContactOffcanvas';
import { EditRecordOffcanvas } from './EditRecordOffcanvas';
import { findAction } from '@/features/work-queue/workQueue';
import { CorrectionsTab, DocumentsTab, MessagesTab, NotificationLogTab, TasksDocumentsTab } from './StudentRecordTabs';
import { STUDENT_TABS, isStudentTab, openPendingTab, pageCount, portalPreviewUrl, studentHeading } from './student360';
import { WithdrawClaimOffcanvas } from './WithdrawClaimOffcanvas';

type Panel = 'contact' | 'record' | 'unlock' | 'link' | 'unlink' | 'withdraw' | 'resend' | 'preview' | 'document' | 'delete';

interface ReasonPanelProps {
  title: string;
  confirmLabel: string;
  busy: boolean;
  error: unknown;
  run: (reason: string) => Promise<unknown>;
  body: string;
}

/** The tabs that show how many rows they hold. */
const TAB_COUNTS: Partial<Record<StudentTab, (student: Student360Dto) => number>> = {
  offers: (student) => student.counts.offers,
  claims: (student) => student.counts.claims,
  tasks: (student) => student.counts.openTasks,
  messages: (student) => student.counts.openThreads,
  corrections: (student) => student.counts.openCorrections,
};

/** The Offers tab lists one student's offers, so the Student column is left out. */
const studentOfferColumns = offerColumns.filter((column) => column.field !== 'student.lastName');

/** `/students/:id/:tab?` Student 360 (DHE_CONSOLE_PLAN.md section 11, C4): one student's record, offers, claims, linking, guardians, tasks, messages, corrections and history. */
export function Student360Page() {
  const { id = '', tab } = useParams();
  const student = useStudent360Query(id);

  if (tab !== undefined && !isStudentTab(tab)) return <Navigate to={paths.student(id)} replace />;
  if (student.isLoading) return <BusyIndicator label="Loading the student" />;
  if (student.error || !student.data) return <ErrorState error={student.error} onRetry={() => void student.refetch()} />;
  return <Student360 student={student.data} tab={tab ?? 'profile'} />;
}

function Student360({ student, tab }: { student: Student360Dto; tab: StudentTab }) {
  const messageFor = useErrorMessage();
  const can = useCan();
  const navigate = useNavigate();
  const [panel, setPanel] = useState<Panel | null>(null);
  const profile = useStudentProfileQuery(student.id);
  const linking = useStudentLinkingQuery(student.id);
  const [unlock, unlocked] = useUnlockStudentMutation();
  const [unlink, unlinked] = useUnlinkStudentMutation();
  const [remove, removed] = useDeleteStudentMutation();
  const [resend, resent] = useResendConfirmationMutation();
  const [invite, invited] = useSendInvitationsMutation();
  const [createPreview, preview] = usePreviewTokenMutation();
  const [impersonate, impersonation] = useImpersonateMutation();
  const toast = useToast();
  const close = () => {
    setPanel(null);
    preview.reset();
  };
  const name = studentHeading(student);
  const latestAttempt = linking.data?.attempts[0] ?? null;
  const studentRef = {
    studentId: student.id,
    displayName: `${student.preferredName ?? student.firstName} ${student.lastName}`,
    lastName: student.lastName,
    firstName: student.firstName,
    sasidLast4: student.sasidLast4,
  };

  // The tab is opened in the click itself, so the browser does not block it, and goes to the portal once the API answers.
  const startImpersonation = () => {
    if (impersonation.isLoading) return;
    const tab = openPendingTab('Opening the student portal…');
    if (!tab) {
      toast.error('Your browser blocked the new tab. Allow pop-ups for the console, then select Impersonate again.');
      return;
    }
    void impersonate(student.id).then((response) => {
      if ('error' in response) {
        tab.close();
        toast.error(messageFor(response.error));
      } else {
        tab.location.replace(response.data.url);
      }
    });
  };

  const button = (actionName: string, label: string, onClick: () => void, extraBlock?: string) => {
    const state = findAction(student.actions, actionName);
    if (!state) return null;
    const allowed = state.allowed && !extraBlock;
    return (
      <button
        type="button"
        className="btn btn-outline-primary"
        disabled={!allowed}
        title={allowed ? undefined : (state.reason ?? extraBlock)}
        onClick={onClick}
      >
        {label}
      </button>
    );
  };

  const reasonPanel = ({ title, confirmLabel, busy, error, run, body }: ReasonPanelProps) => (
    <ReasonOffcanvas
      title={title}
      confirmLabel={confirmLabel}
      busy={busy}
      error={error ? messageFor(error) : undefined}
      onClose={close}
      onConfirm={(reason) => {
        void run(reason).then((response) => {
          if (response && typeof response === 'object' && !('error' in response)) close();
        });
      }}
    >
      <p>{body}</p>
    </ReasonOffcanvas>
  );

  return (
    <>
      <PageHeader
        title={name}
        subtitle={
          <span className="d-flex flex-wrap align-items-center gap-2">
            <span>SASID ending {student.sasidLast4}</span>
            <span className="text-secondary">
              {student.highSchool}, {student.district}
            </span>
            <span>Class of {student.classYear}</span>
            <StatusBadge status={student.linkStatus} />
            {student.isUnder18 && <span className="badge text-bg-warning">Under 18</span>}
          </span>
        }
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Students & Profiles', to: paths.students },
          { label: name },
        ]}
        actions={
          <div className="d-flex flex-wrap gap-2">
            {can('students.editContact') && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={!profile.data}
                onClick={() => setPanel('contact')}
              >
                Edit contact
              </button>
            )}
            {can('students.editRecord') && (
              <button
                type="button"
                className="btn btn-outline-primary"
                disabled={!profile.data}
                onClick={() => setPanel('record')}
              >
                Edit record
              </button>
            )}
            {can('documentRequests.manage') && (
              <button type="button" className="btn btn-outline-primary" onClick={() => setPanel('document')}>
                Request a document
              </button>
            )}
            {can('students.editContact') && student.linkStatus === 'NotLinked' && student.invitation?.status !== 'Accepted' && (
              <button
                type="button"
                className="btn btn-outline-primary"
                disabled={invited.isLoading}
                onClick={() => {
                  void invite([student.id]).then((response) => {
                    if ('error' in response) toast.error(messageFor(response.error));
                    else if (response.data.sent === 1) toast.success('The link invitation was sent.');
                    else toast.warning(response.data.skipped[0]?.reason ?? 'Nothing was sent.');
                  });
                }}
              >
                Send link invitation
              </button>
            )}
            {button('Unlock', 'Unlock', () => setPanel('unlock'))}
            {button(
              'LinkToStudent',
              'Link to this student',
              () => setPanel('link'),
              latestAttempt ? undefined : 'No account has tried to link to this record yet.',
            )}
            {button('Unlink', 'Unlink', () => setPanel('unlink'))}
            {button('WithdrawClaim', 'Withdraw claim', () => setPanel('withdraw'))}
            {button('ResendConfirmation', 'Resend confirmation email', () => setPanel('resend'))}
            {button('ViewAsStudent', 'View as student', () => setPanel('preview'))}
            {button('Impersonate', 'Impersonate', startImpersonation)}
            {can('students.manage') && (
              <DeleteButton
                state={findAction(student.actions, 'Delete')}
                onClick={() => setPanel('delete')}
              />
            )}
          </div>
        }
      />

      <div className="d-flex align-items-center gap-3 mb-4" style={{ maxWidth: '28rem' }}>
        <span className="small text-secondary text-nowrap">Saved completeness</span>
        <div
          className="progress flex-grow-1"
          role="progressbar"
          aria-label="Saved profile completeness"
          aria-valuenow={student.completenessPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="progress-bar" style={{ width: `${String(student.completenessPercent)}%` }} />
        </div>
        <span className="small fw-semibold tabular-nums">{student.completenessPercent}%</span>
      </div>

      <nav aria-label="Student" className="mb-4">
        <ul className="nav nav-tabs">
          {STUDENT_TABS.map((item) => {
            const count = TAB_COUNTS[item.value]?.(student) ?? null;
            return (
              <li key={item.value} className="nav-item">
                <Link
                  to={paths.student(student.id, item.value)}
                  className={`nav-link ${tab === item.value ? 'active' : ''}`}
                  aria-current={tab === item.value ? 'page' : undefined}
                >
                  {item.label}
                  {count !== null && <span className="badge text-bg-light border ms-2">{formatNumber(count)}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {tab === 'profile' && <ProfileTab student={student} profile={profile} />}
      {tab === 'offers' && (
        <DataGrid
          resource={studentOffersResource(student.id)}
          label="Offers"
          columns={studentOfferColumns}
          rowKey={offerKey}
          searchPlaceholder="College or program"
          emptyTitle="No offers for this student"
        />
      )}
      {tab === 'claims' && <ClaimsTab studentId={student.id} />}
      {tab === 'linking' && (
        <SectionCard
          title="Linking"
          description="Every attempt to find and confirm this record, newest first. Answers to identity questions are never stored."
        >
          {linking.isLoading ? (
            <BusyIndicator label="Loading the sign-in attempts" />
          ) : linking.error || !linking.data ? (
            <ErrorState error={linking.error} onRetry={() => void linking.refetch()} />
          ) : (
            <>
              <dl className="row small mb-3">
                <dt className="col-sm-3">Link status</dt>
                <dd className="col-sm-9">
                  <StatusBadge status={linking.data.linkStatus} />
                </dd>
                <dt className="col-sm-3">Linked account</dt>
                <dd className="col-sm-9">
                  {linking.data.linkedAccountEmail ?? <span className="text-secondary">None</span>}
                  {student.linkedAt && (
                    <span className="d-block text-secondary">
                      Linked <DateText value={student.linkedAt} />
                    </span>
                  )}
                </dd>
                {student.invitation && (
                  <>
                    <dt className="col-sm-3">Link invitation</dt>
                    <dd className="col-sm-9">
                      <InvitationState invitation={student.invitation} />
                    </dd>
                  </>
                )}
                <dt className="col-sm-3">Failed question sets</dt>
                <dd className="col-sm-9">{linking.data.failedSetCount}</dd>
              </dl>
              <IdentityAnswerKey answers={linking.data.identityAnswers} />
              <AttemptsTable attempts={linking.data.attempts} />
            </>
          )}
        </SectionCard>
      )}
      {tab === 'guardians' && <GuardiansTab studentId={student.id} />}
      {tab === 'tasks' && <TasksDocumentsTab studentId={student.id} />}
      {tab === 'documents' && <DocumentsTab studentId={student.id} />}
      {tab === 'messages' && <MessagesTab studentId={student.id} />}
      {tab === 'notifications' && <NotificationLogTab studentId={student.id} />}
      {tab === 'corrections' && <CorrectionsTab studentId={student.id} />}
      {tab === 'history' && <HistoryTab studentId={student.id} />}

      {panel === 'document' && (
        <NewDocumentRequestOffcanvas
          college={null}
          student={{ id: student.id, name }}
          onCreated={() => {
            close();
            toast.success('The document request was sent. The student sees it in their checklist.');
          }}
          onClose={close}
        />
      )}
      {panel === 'contact' && profile.data && (
        <EditContactOffcanvas studentId={student.id} studentName={name} contact={profile.data.contact} onClose={close} />
      )}
      {panel === 'record' && profile.data && (
        <EditRecordOffcanvas
          studentId={student.id}
          studentName={name}
          profile={profile.data}
          currentSchool={{ name: student.highSchool, district: student.district }}
          onClose={close}
        />
      )}
      {panel === 'unlock' &&
        reasonPanel({
          title: `Unlock ${name}`,
          confirmLabel: 'Unlock',
          busy: unlocked.isLoading,
          error: unlocked.error,
          run: (reason) => unlock({ id: student.id, body: { reason } }),
          body: 'The student gets three new sets of identity questions and an in-app message. Check who they are before you unlock.',
        })}
      {panel === 'unlink' &&
        reasonPanel({
          title: `Unlink ${name}`,
          confirmLabel: 'Unlink',
          busy: unlinked.isLoading,
          error: unlinked.error,
          run: (reason) => unlink({ id: student.id, body: { reason } }),
          body: 'The account is signed out everywhere and can no longer see this record. Claims are not changed. The student gets an in-app message.',
        })}
      {panel === 'delete' &&
        reasonPanel({
          title: `Delete ${name}`,
          confirmLabel: 'Delete student',
          busy: removed.isLoading,
          error: removed.error,
          run: async (reason) => {
            const response = await remove({ id: student.id, body: { reason } });
            if (!('error' in response)) void navigate(paths.students);
            return response;
          },
          body: 'The student and their offers are removed from the console and the portal. The audit log keeps them. A record linked to an account, or with a claim, cannot be deleted.',
        })}
      {panel === 'withdraw' && student.submittedClaimNumber && (
        <WithdrawClaimOffcanvas claimNumber={student.submittedClaimNumber} studentName={name} onClose={close} />
      )}
      {panel === 'resend' &&
        reasonPanel({
          title: 'Resend confirmation email',
          confirmLabel: 'Send',
          busy: resent.isLoading,
          error: resent.error,
          run: async (reason) => {
            const response = await resend({ id: student.id, body: { reason } });
            if (!('error' in response)) toast.success(`The confirmation email for claim ${student.submittedClaimNumber ?? ''} was sent again.`);
            return response;
          },
          body: `The claim confirmation email for ${student.submittedClaimNumber ?? 'the submitted claim'} goes again to the contact email on the claim, or the student's email when the claim has none.`,
        })}
      {panel === 'preview' && (
        <ConfirmOffcanvas
          title={`View as ${name}`}
          confirmLabel={preview.data ? 'Get a new link' : 'Get the link'}
          busy={preview.isLoading}
          error={preview.error ? messageFor(preview.error) : undefined}
          onConfirm={() => void createPreview(student.id)}
          onClose={close}
        >
          <p>
            The portal opens as this student sees it, read-only: nothing can be changed. The link works for 5 minutes and
            opening it is kept in the audit log.
          </p>
          {preview.data && (
            <p>
              <a
                className="btn btn-primary"
                href={portalPreviewUrl(env.portalUrl, preview.data.token)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open the portal <i className="bi bi-box-arrow-up-right ms-1" aria-hidden="true" />
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
              <span className="d-block small text-secondary mt-2">
                Works until <DateText value={preview.data.expiresAt} />
              </span>
            </p>
          )}
        </ConfirmOffcanvas>
      )}
      {panel === 'link' && latestAttempt && (
        <LinkOffcanvas
          linkAttemptId={latestAttempt.id}
          accountEmail={latestAttempt.accountEmail}
          student={studentRef}
          onClose={close}
        />
      )}
    </>
  );
}

function DeleteButton({ state, onClick }: { state: ActionStateDto | undefined; onClick: () => void }) {
  if (!state) return null;
  return (
    <button
      type="button"
      className="btn btn-outline-danger"
      disabled={!state.allowed}
      title={state.allowed ? undefined : (state.reason ?? undefined)}
      onClick={onClick}
    >
      Delete
    </button>
  );
}

/** Where the record's link invitation stands. An accepted one made the account; the student still has to verify the record. */
function InvitationState({ invitation }: { invitation: StudentInvitationSummaryDto }) {
  if (invitation.status === 'Accepted' && invitation.acceptedAt) {
    return (
      <>
        Account created <DateText value={invitation.acceptedAt} format="date" /> with {invitation.email}
        <span className="d-block text-secondary">
          Not linked yet: the student still has to find the record and answer the identity questions.
        </span>
      </>
    );
  }
  return (
    <>
      Sent <DateText value={invitation.sentAt} format="date" /> to {invitation.email}
      <span className="d-block text-secondary">
        {invitation.status === 'Expired' ? (
          'Expired. Send a new invitation.'
        ) : (
          <>
            Not accepted yet. Expires <DateText value={invitation.expiresAt} format="date" />.
          </>
        )}
      </span>
    </>
  );
}

/** The right answer to each active identity question, so staff can help a student who is stuck. */
function IdentityAnswerKey({ answers }: { answers: IdentityAnswerKeyDto[] }) {
  if (answers.length === 0) return null;
  return (
    <div className="mb-4">
      <h3 className="h6">Identity question answers</h3>
      <p className="small text-secondary mb-2">
        The answer the portal accepts for each active question, from the DESE record. A question with no value on the record is never asked.
      </p>
      <dl className="row small mb-0">
        {answers.map((a) => (
          <Fragment key={a.code}>
            <dt className="col-sm-5">
              {a.prompt}
              {a.isSchoolHistory && <span className="badge text-bg-light border ms-2">School history</span>}
            </dt>
            <dd className="col-sm-7">{a.answer ?? <span className="text-secondary">Not on the record (not asked)</span>}</dd>
          </Fragment>
        ))}
      </dl>
    </div>
  );
}

interface ProfileQueryState {
  isLoading: boolean;
  error?: unknown;
  data?: StudentProfileTabDto;
  refetch: () => unknown;
}

function ProfileTab({ student, profile }: { student: Student360Dto; profile: ProfileQueryState }) {
  if (profile.isLoading) return <BusyIndicator label="Loading the profile" />;
  if (profile.error || !profile.data) return <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />;
  const data: StudentProfileTabDto = profile.data;
  const { contact, dese } = data;
  const empty = <span className="text-secondary">Not given</span>;

  return (
    <div className="row g-4">
      <div className="col-12 col-xl-4">
        <SectionCard title="Record">
          <dl className="row small mb-0">
            <dt className="col-6">SASID</dt>
            <dd className="col-6 font-monospace">{data.sasid}</dd>
            <dt className="col-6">Legal name</dt>
            <dd className="col-6">
              {[data.record.firstName, data.record.middleName, data.record.lastName, data.record.suffix].filter(Boolean).join(' ')}
            </dd>
            <dt className="col-6">Date of birth</dt>
            <dd className="col-6">
              {formatDate(student.dateOfBirth)} (age {student.age})
            </dd>
            <dt className="col-6">Preferred name</dt>
            <dd className="col-6">{contact.preferredName ?? empty}</dd>
            <dt className="col-6">Email</dt>
            <dd className="col-6 text-break">{contact.email ?? empty}</dd>
            <dt className="col-6">Mobile phone</dt>
            <dd className="col-6">{contact.mobilePhone ?? empty}</dd>
            <dt className="col-6">Text messages</dt>
            <dd className="col-6">{contact.smsOptIn ? 'On' : 'Off'}</dd>
            <dt className="col-6">Preferred language</dt>
            <dd className="col-6">{contact.preferredLanguage.toUpperCase()}</dd>
            <dt className="col-6">Home address</dt>
            <dd className="col-6">
              {dese.addressLine1}
              {dese.addressLine2 && <span className="d-block">{dese.addressLine2}</span>}
              <span className="d-block">
                {dese.city}, {dese.state} {dese.postalCode}
              </span>
            </dd>
            <dt className="col-6">Middle school</dt>
            <dd className="col-6">{dese.middleSchoolName ?? empty}</dd>
          </dl>
        </SectionCard>
      </div>
      <div className="col-12 col-xl-8">
        {data.form ? (
          <DynamicForm key={`${data.form.templateCode}-${String(data.form.templateVersion)}`} form={data.form} />
        ) : (
          <SectionCard title="Profile">
            <EmptyState
              title="No student profile template is published"
              description="Publish a student profile template to see this student's answers."
              icon="bi-ui-checks"
            />
          </SectionCard>
        )}
      </div>
    </div>
  );
}

function ClaimsTab({ studentId }: { studentId: string }) {
  const claims = useStudentClaimsQuery(studentId);
  if (claims.isLoading) return <BusyIndicator label="Loading the claims" />;
  if (claims.error || !claims.data) return <ErrorState error={claims.error} onRetry={() => void claims.refetch()} />;
  return (
    <SectionCard title="Claims" description="Every claim this student started, newest first.">
      {claims.data.length === 0 ? (
        <EmptyState title="No claims yet" description="The student has not claimed a spot." icon="bi-patch-check" />
      ) : (
        <ClaimsTable claims={claims.data} />
      )}
    </SectionCard>
  );
}

function ClaimsTable({ claims }: { claims: ConsoleClaimRowDto[] }) {
  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0">
        <caption className="visually-hidden">Claims</caption>
        <thead>
          <tr>
            <th scope="col">Claim</th>
            <th scope="col">College and program</th>
            <th scope="col">Status</th>
            <th scope="col">Housing</th>
            <th scope="col">Submitted</th>
            <th scope="col">Delivery</th>
          </tr>
        </thead>
        <tbody>
          {claims.map((claim) => (
            <tr key={claim.id}>
              <td className="font-monospace">{claim.claimNumber}</td>
              <td>
                {claim.institution.shortName}
                {claim.programName && <span className="d-block small text-secondary">{claim.programName}</span>}
              </td>
              <td>
                <StatusBadge status={claim.status} />
              </td>
              <td>{claim.housingInterest ? humanize(claim.housingInterest) : <span className="text-secondary">Not given</span>}</td>
              <td className="small">
                {claim.submittedAt ? <DateText value={claim.submittedAt} /> : <span className="text-secondary">Not yet</span>}
              </td>
              <td>
                {claim.deliveryStatus ? (
                  <StatusBadge status={claim.deliveryStatus} />
                ) : (
                  <span className="text-secondary">None</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GuardiansTab({ studentId }: { studentId: string }) {
  const guardians = useStudentGuardiansQuery(studentId);
  if (guardians.isLoading) return <BusyIndicator label="Loading the guardians" />;
  if (guardians.error || !guardians.data) return <ErrorState error={guardians.error} onRetry={() => void guardians.refetch()} />;
  return (
    <SectionCard title="Guardians" description="Who the student invited to follow along, and what each can see.">
      {guardians.data.length === 0 ? (
        <EmptyState title="No guardians invited" icon="bi-people" />
      ) : (
        <GuardiansTable guardians={guardians.data} />
      )}
    </SectionCard>
  );
}

function GuardiansTable({ guardians }: { guardians: ConsoleGuardianAccessDto[] }) {
  const yesNo = (value: boolean) => (value ? 'Yes' : 'No');
  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0">
        <caption className="visually-hidden">Guardians</caption>
        <thead>
          <tr>
            <th scope="col">Guardian</th>
            <th scope="col">Relationship</th>
            <th scope="col">Status</th>
            <th scope="col">Sees offers</th>
            <th scope="col">Sees claim status</th>
            <th scope="col">Gets reminders</th>
            <th scope="col">Dates</th>
          </tr>
        </thead>
        <tbody>
          {guardians.map((guardian) => (
            <tr key={guardian.id}>
              <td>
                {guardian.guardianName ?? <span className="text-secondary">Not accepted yet</span>}
                <span className="d-block small text-secondary text-break">{guardian.inviteEmail}</span>
              </td>
              <td>{guardian.relationship}</td>
              <td>
                <StatusBadge status={guardian.status} />
              </td>
              <td>{yesNo(guardian.canSeeOffers)}</td>
              <td>{yesNo(guardian.canSeeClaimStatus)}</td>
              <td>{yesNo(guardian.canGetReminders)}</td>
              <td className="small">
                {guardian.invitedAt && (
                  <span className="d-block">
                    Invited <DateText value={guardian.invitedAt} format="date" />
                  </span>
                )}
                {guardian.acceptedAt && (
                  <span className="d-block">
                    Accepted <DateText value={guardian.acceptedAt} format="date" />
                  </span>
                )}
                {guardian.revokedAt && (
                  <span className="d-block">
                    Revoked <DateText value={guardian.revokedAt} format="date" />
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HistoryTab({ studentId }: { studentId: string }) {
  const [page, setPage] = useState(1);
  const history = useStudentHistoryQuery({ id: studentId, page });
  const pages = history.data ? pageCount(history.data.totalCount, history.data.pageSize) : 1;

  return (
    <SectionCard
      title="History"
      description="Every change to this student's record, offers, claims, guardians and profile answers. Newest first."
    >
      {history.isLoading ? (
        <BusyIndicator label="Loading the history" />
      ) : history.error || !history.data ? (
        <ErrorState error={history.error} onRetry={() => void history.refetch()} />
      ) : (
        <>
          <AuditTable entries={history.data.items} caption="Student history" />
          <Pager label="History pages" page={page} pages={pages} busy={history.isFetching} onPage={setPage} />
        </>
      )}
    </SectionCard>
  );
}
