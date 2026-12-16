import {
  type ConsoleClaimDetailDto,
  DateText,
  ErrorState,
  FormAlert,
  LoadingPlaceholder,
  PageHeader,
  SectionCard,
  StatusBadge,
  useErrorMessage,
} from '@mmf/shared';
import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { useAcknowledgeClaimMutation, useConsoleClaimQuery } from '@/api/claimsApi';
import { paths } from '@/app/paths';

const HOUSING: Record<string, string> = { OnCampus: 'On campus', Commute: 'Commuting', Undecided: 'Not sure yet' };
const yesNo = (value: boolean) => (value ? 'Yes' : 'No');

function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="row mb-0">
      {items.map(([label, value]) => (
        <div key={label} className="col-12 d-flex flex-wrap py-1">
          <dt className="col-sm-5 fw-semibold text-secondary">{label}</dt>
          <dd className="col-sm-7 mb-0">{value || <span className="text-secondary">Not given</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

/** `/claims/:claimNumber` One submitted claim: who, what they chose, their answers, and what happened since. */
export function ClaimPage() {
  const { id = '' } = useParams();
  const claim = useConsoleClaimQuery(id);
  if (claim.isLoading) return <LoadingPlaceholder label="Loading the claim" lines={8} />;
  if (claim.error || !claim.data) return <ErrorState error={claim.error} onRetry={() => void claim.refetch()} />;
  return <Claim claim={claim.data} />;
}

function Claim({ claim }: { claim: ConsoleClaimDetailDto }) {
  const messageFor = useErrorMessage();
  const [acknowledge, acknowledged] = useAcknowledgeClaimMutation();
  const student = claim.student;
  const name = `${student.firstName} ${student.lastName}`;

  return (
    <>
      <PageHeader
        title={`Claim ${claim.claimNumber}`}
        subtitle={
          <span className="d-flex flex-wrap align-items-center gap-2">
            <span>
              {name} at {claim.institution}, {claim.term}
            </span>
            <StatusBadge status={claim.status} />
          </span>
        }
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Claims', to: paths.claims },
          { label: claim.claimNumber },
        ]}
        actions={
          claim.canAcknowledge ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={acknowledged.isLoading}
              onClick={() => void acknowledge(claim.claimNumber)}
            >
              {acknowledged.isLoading ? 'Confirming...' : 'Confirm we have this claim'}
            </button>
          ) : undefined
        }
      />
      <FormAlert message={acknowledged.error ? messageFor(acknowledged.error) : undefined} />
      {claim.canAcknowledge && (
        <p className="alert alert-info">
          This student claimed a spot at {claim.institution}. Confirm you have the claim and they will see it as
          &quot;Received by college&quot; in their tracker.
        </p>
      )}
      {claim.status === 'Withdrawn' && (
        <p className="alert alert-secondary">
          The student withdrew this claim{claim.withdrawnAt ? ' on ' : ''}
          {claim.withdrawnAt && <DateText value={claim.withdrawnAt} />}.
        </p>
      )}

      <div className="row g-4">
        <div className="col-lg-6">
          <SectionCard title="Student">
            <Facts
              items={[
                [
                  'Name',
                  student.studentId ? <Link to={`${paths.students}/${student.studentId}`}>{name}</Link> : name,
                ],
                ['Goes by', student.preferredName],
                ['SASID (last 4)', student.sasidLast4],
                ['High school', `${student.highSchool}, class of ${String(student.classYear)}`],
                ['Email', claim.contactEmail ?? student.email],
                ['Mobile phone', claim.contactMobilePhone ?? student.mobilePhone],
                ['Text messages', yesNo(claim.contactSmsOptIn)],
              ]}
            />
          </SectionCard>
        </div>
        <div className="col-lg-6">
          <SectionCard title="What they chose">
            <Facts
              items={[
                ['College', claim.institution],
                ['Program', claim.program ?? (claim.programUndecided ? 'Not sure yet' : null)],
                ['Housing', claim.housing ? (HOUSING[claim.housing] ?? claim.housing) : null],
                ['Needs an accommodation', yesNo(claim.accommodationFlag)],
                ['Learning community interest', yesNo(claim.llcInterest)],
                ['Signed as', claim.typedName],
                ['Guardian consent needed', yesNo(claim.requiresGuardianConsent)],
                ['Submitted', claim.submittedAt ? <DateText value={claim.submittedAt} /> : null],
                ['Confirmed by the college', claim.acknowledgedAt ? <DateText value={claim.acknowledgedAt} /> : 'Not yet'],
              ]}
            />
          </SectionCard>
        </div>
        <div className="col-lg-6">
          <SectionCard title={`Answers to ${claim.institution}'s questions`}>
            {claim.collegeAnswers.length === 0 ? (
              <p className="mb-0 text-secondary">This college had no questions for the student to answer.</p>
            ) : (
              <Facts items={claim.collegeAnswers.map((a) => [a.question, a.answer])} />
            )}
          </SectionCard>
        </div>
        <div className="col-lg-6">
          <SectionCard title="What the student agreed to">
            {claim.acknowledgments.length === 0 ? (
              <p className="mb-0 text-secondary">Nothing recorded.</p>
            ) : (
              <ul className="list-unstyled mb-0">
                {claim.acknowledgments.map((a) => (
                  <li key={`${a.title}-${a.acceptedAt}`} className="py-1">
                    {a.title}
                    <span className="d-block small text-secondary">
                      Accepted <DateText value={a.acceptedAt} />, wording version {a.version}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
        <div className="col-12">
          <SectionCard title="Sent to the college">
            {claim.deliveries.length === 0 ? (
              <p className="mb-0 text-secondary">Nothing has been sent to {claim.institution} for this claim.</p>
            ) : (
              <ul className="list-unstyled mb-0">
                {claim.deliveries.map((delivery) => (
                  <li key={delivery.id} className="d-flex flex-wrap align-items-center gap-2 py-1">
                    <Link to={paths.delivery(delivery.id)}>
                      {delivery.action === 'Withdraw' ? 'Withdrawal record' : 'Claim record'}
                    </Link>
                    <StatusBadge status={delivery.status} />
                    <span className="small text-secondary">
                      {delivery.attemptCount === 1 ? '1 attempt' : `${String(delivery.attemptCount)} attempts`}
                      {delivery.lastAttemptAt && (
                        <>
                          , last <DateText value={delivery.lastAttemptAt} />
                        </>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
        <div className="col-12">
          <SectionCard title="Timeline">
            <ol className="list-unstyled mb-0">
              {[...claim.events].reverse().map((event) => (
                <li key={`${event.type}-${event.occurredAt}`} className="py-1">
                  {event.summary}
                  <span className="d-block small text-secondary">
                    <DateText value={event.occurredAt} /> by {event.actor.toLowerCase()}
                  </span>
                </li>
              ))}
            </ol>
          </SectionCard>
        </div>
      </div>
    </>
  );
}
