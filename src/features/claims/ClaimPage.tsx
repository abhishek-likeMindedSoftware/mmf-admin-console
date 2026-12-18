import {
  type ConsoleClaimDetailDto,
  type ConsoleDocumentRequestDetailDto,
  DateText,
  ErrorState,
  FormAlert,
  BusyIndicator,
  PageHeader,
  SectionCard,
  StatusBadge,
  useErrorMessage,
} from '@mmf/shared';
import { type ReactNode, useId, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useAcknowledgeClaimMutation, useConsoleClaimQuery } from '@/api/claimsApi';
import { paths } from '@/app/paths';
import { RequestDocumentAction, RequestSentNotice } from '@/features/document-requests/RequestDocumentAction';

const HOUSING: Record<string, string> = { OnCampus: 'On campus', Commute: 'Commuting', Undecided: 'Not sure yet' };
const yesNo = (value: boolean) => (value ? 'Yes' : 'No');
/** Every program chosen, comma separated; the single program on claims saved before choices were kept. */
const programText = (claim: ConsoleClaimDetailDto): string | null =>
  claim.programs.length > 0 ? claim.programs.join(', ') : claim.program;

type Answer = ConsoleClaimDetailDto['profileAnswers'][number];
type TabKey = 'overview' | 'profile' | 'college' | 'activity';

/** One label and value pair. An empty value reads "Not given" so a missing answer is never a blank gap. */
function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="col-sm-6 col-xl-4">
      <dt className="small text-uppercase fw-semibold text-secondary">{label}</dt>
      <dd className="mb-0 text-break">{value || <span className="text-secondary">Not given</span>}</dd>
    </div>
  );
}

function FactGrid({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="row g-3 mb-0">
      {items.map(([label, value]) => (
        <Fact key={label} label={label} value={value} />
      ))}
    </dl>
  );
}

/** Answers grouped under their template section heading, in the order the template places them. */
function AnswerGroups({ answers, empty }: { answers: Answer[]; empty: string }) {
  const groups = useMemo(() => {
    const bySection = new Map<string, Answer[]>();
    for (const answer of answers) bySection.set(answer.section, [...(bySection.get(answer.section) ?? []), answer]);
    return [...bySection.entries()];
  }, [answers]);

  if (groups.length === 0) return <p className="mb-0 text-secondary">{empty}</p>;
  return (
    <div className="row g-4">
      {groups.map(([section, items]) => (
        <div key={section} className="col-12">
          <section aria-label={section} className="border rounded-3 p-3 bg-white">
            <h3 className="h6 text-primary mb-3">{section}</h3>
            <dl className="row g-3 mb-0">
              {items.map((item) => (
                <Fact key={`${section}-${item.question}`} label={item.question} value={item.answer} />
              ))}
            </dl>
          </section>
        </div>
      ))}
    </div>
  );
}

function initials(first: string, last: string) {
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

/** `/claims/:claimNumber` One submitted claim: who the student is, what they chose, every answer, and what happened since. */
export function ClaimPage() {
  const { id = '' } = useParams();
  const claim = useConsoleClaimQuery(id);
  if (claim.isLoading) return <BusyIndicator label="Loading the claim" />;
  if (claim.error || !claim.data) return <ErrorState error={claim.error} onRetry={() => void claim.refetch()} />;
  return <Claim claim={claim.data} />;
}

function Claim({ claim }: { claim: ConsoleClaimDetailDto }) {
  const messageFor = useErrorMessage();
  const [acknowledge, acknowledged] = useAcknowledgeClaimMutation();
  const [tab, setTab] = useState<TabKey>('overview');
  const [requested, setRequested] = useState<ConsoleDocumentRequestDetailDto | null>(null);
  const tabsId = useId();
  const student = claim.student;
  const name = `${student.firstName} ${student.lastName}`;

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'profile', label: 'Student Profile', count: claim.profileAnswers.length },
    { key: 'college', label: `${claim.institution} Questions`, count: claim.collegeAnswers.length },
    { key: 'activity', label: 'Activity' },
  ];

  return (
    <>
      <PageHeader
        title={`Claim ${claim.claimNumber}`}
        subtitle={`${name} at ${claim.institution}, ${claim.term}`}
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Claims', to: paths.claims },
          { label: claim.claimNumber },
        ]}
        actions={
          <div className="d-flex flex-wrap gap-2">
            <RequestDocumentAction student={{ id: student.requestStudentId, name }} onRequested={setRequested} />
            {claim.canAcknowledge && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={acknowledged.isLoading}
                onClick={() => void acknowledge(claim.claimNumber)}
              >
                {acknowledged.isLoading ? 'Confirming...' : 'Confirm we have this claim'}
              </button>
            )}
          </div>
        }
      />
      <FormAlert message={acknowledged.error ? messageFor(acknowledged.error) : undefined} />
      {requested && <RequestSentNotice request={requested} />}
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

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body d-flex flex-wrap align-items-center gap-3 p-4">
          <div
            aria-hidden="true"
            className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-semibold flex-shrink-0"
            style={{ width: 64, height: 64, fontSize: '1.4rem' }}
          >
            {initials(student.firstName, student.lastName)}
          </div>
          <div className="flex-grow-1">
            <h2 className="h4 mb-1">
              {student.studentId ? <Link to={`${paths.students}/${student.studentId}`}>{name}</Link> : name}
              {student.preferredName && <span className="ms-2 fs-6 text-secondary">goes by {student.preferredName}</span>}
            </h2>
            <p className="mb-2 text-secondary">
              {student.highSchool}, class of {student.classYear} &middot; SASID ending {student.sasidLast4}
            </p>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <StatusBadge status={claim.status} />
              <span className="badge text-bg-light border">{claim.institution}</span>
              <span className="badge text-bg-light border">{programText(claim) ?? (claim.programUndecided ? 'Program not chosen yet' : 'No program')}</span>
              {claim.housing && <span className="badge text-bg-light border">{HOUSING[claim.housing] ?? claim.housing}</span>}
              {claim.accommodationFlag && <span className="badge text-bg-warning">Needs an accommodation</span>}
              {claim.requiresGuardianConsent && <span className="badge text-bg-warning">Guardian consent needed</span>}
            </div>
          </div>
          <dl className="mb-0 text-sm-end">
            <dt className="small text-uppercase fw-semibold text-secondary">Submitted</dt>
            <dd className="mb-2">{claim.submittedAt ? <DateText value={claim.submittedAt} /> : 'Not submitted'}</dd>
            <dt className="small text-uppercase fw-semibold text-secondary">Confirmed by the college</dt>
            <dd className="mb-0">{claim.acknowledgedAt ? <DateText value={claim.acknowledgedAt} /> : 'Not yet'}</dd>
          </dl>
        </div>
      </div>

      <div role="tablist" aria-label="Claim sections" className="nav nav-tabs mb-4 flex-nowrap overflow-auto">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            id={`${tabsId}-${t.key}-tab`}
            aria-selected={tab === t.key}
            aria-controls={`${tabsId}-${t.key}`}
            tabIndex={tab === t.key ? 0 : -1}
            className={`nav-link text-nowrap ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}
            onKeyDown={(event) => {
              const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
              if (step === 0) return;
              const next = tabs[(tabs.findIndex((x) => x.key === t.key) + step + tabs.length) % tabs.length];
              if (!next) return;
              setTab(next.key);
              document.getElementById(`${tabsId}-${next.key}-tab`)?.focus();
            }}
          >
            {t.label}
            {t.count !== undefined && <span className="badge rounded-pill text-bg-secondary ms-2">{t.count}</span>}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`${tabsId}-${tab}`} aria-labelledby={`${tabsId}-${tab}-tab`}>
        {tab === 'overview' && (
          <div className="row g-4">
            <div className="col-lg-6">
              <SectionCard title="Contact">
                <FactGrid
                  items={[
                    ['Email', claim.contactEmail ?? student.email],
                    ['Mobile phone', claim.contactMobilePhone ?? student.mobilePhone],
                    ['Text messages', yesNo(claim.contactSmsOptIn)],
                  ]}
                />
              </SectionCard>
            </div>
            <div className="col-lg-6">
              <SectionCard title="What they chose">
                <FactGrid
                  items={[
                    ['College', claim.institution],
                    [claim.programs.length > 1 ? 'Programs' : 'Program', programText(claim) ?? (claim.programUndecided ? 'Not sure yet' : null)],
                    ['Housing', claim.housing ? (HOUSING[claim.housing] ?? claim.housing) : null],
                    ['Needs an accommodation', yesNo(claim.accommodationFlag)],
                    ['Learning community interest', yesNo(claim.llcInterest)],
                    ['Signed as', claim.typedName],
                  ]}
                />
              </SectionCard>
            </div>
            <div className="col-12">
              <SectionCard title="What the student agreed to">
                {claim.acknowledgments.length === 0 ? (
                  <p className="mb-0 text-secondary">Nothing recorded.</p>
                ) : (
                  <ul className="list-unstyled mb-0">
                    {claim.acknowledgments.map((a) => (
                      <li key={`${a.title}-${a.acceptedAt}`} className="py-1">
                        <i className="bi bi-check-circle-fill text-success me-2" aria-hidden="true" />
                        {a.title}
                        <span className="d-block small text-secondary ms-4">
                          Accepted <DateText value={a.acceptedAt} />, wording version {a.version}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </SectionCard>
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <SectionCard title="Student profile answers">
            <AnswerGroups
              answers={claim.profileAnswers}
              empty="The student has not answered any profile questions that are shared with the college."
            />
          </SectionCard>
        )}

        {tab === 'college' && (
          <SectionCard title={`Answers to ${claim.institution}'s questions`}>
            <AnswerGroups answers={claim.collegeAnswers} empty="This college had no questions for the student to answer." />
          </SectionCard>
        )}

        {tab === 'activity' && (
          <div className="row g-4">
            <div className="col-lg-7">
              <SectionCard title="Timeline">
                <ol className="list-unstyled mb-0 border-start ps-3">
                  {[...claim.events].reverse().map((event) => (
                    <li key={`${event.type}-${event.occurredAt}`} className="py-2">
                      {event.summary}
                      <span className="d-block small text-secondary">
                        <DateText value={event.occurredAt} /> by {event.actor.toLowerCase()}
                      </span>
                    </li>
                  ))}
                </ol>
              </SectionCard>
            </div>
            <div className="col-lg-5">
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
          </div>
        )}
      </div>
    </>
  );
}
