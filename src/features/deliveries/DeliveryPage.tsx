import {
  type ConsoleDocumentRequestDetailDto,
  DateText,
  type DeliveryDetailDto,
  ErrorState,
  LoadingPlaceholder,
  PageHeader,
  SectionCard,
  StatusBadge,
  formatNumber,
  useErrorMessage,
} from '@mmf/shared';
import { type ReactNode, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useAcknowledgeDeliveriesMutation, useDeliveryQuery, useResendDeliveryMutation } from '@/api/deliveriesApi';
import { type DeliveryTab, paths } from '@/app/paths';
import { AuditTable } from '@/components/AuditTable';
import { ConfirmOffcanvas } from '@/components/ConfirmOffcanvas';
import { ReasonOffcanvas } from '@/components/ReasonOffcanvas';
import { RequestDocumentAction, RequestSentNotice } from '@/features/document-requests/RequestDocumentAction';
import { HOUSING_LABELS, actionLabel, channelLabel } from './deliveryLabels';

const tabs: { value: DeliveryTab; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'payload', label: 'Payload' },
  { value: 'attempts', label: 'Attempts' },
  { value: 'history', label: 'History' },
];

const isTab = (value: string | undefined): value is DeliveryTab => tabs.some((tab) => tab.value === value);

const RESEND = 'Resend';
const ACKNOWLEDGE = 'Acknowledge';

/** `/deliveries/:id/:tab?` One record sent to a college (DHE_CONSOLE_PLAN.md section 11, C6). */
export function DeliveryPage() {
  const { id = '', tab } = useParams();
  const delivery = useDeliveryQuery(id);

  if (tab !== undefined && !isTab(tab)) return <Navigate to={paths.delivery(id)} replace />;
  if (delivery.isLoading) return <LoadingPlaceholder label="Loading the delivery" lines={8} />;
  if (delivery.error || !delivery.data) return <ErrorState error={delivery.error} onRetry={() => void delivery.refetch()} />;
  return <Delivery delivery={delivery.data} tab={tab ?? 'overview'} />;
}

function Delivery({ delivery, tab }: { delivery: DeliveryDetailDto; tab: DeliveryTab }) {
  const messageFor = useErrorMessage();
  const [resend, resent] = useResendDeliveryMutation();
  const [acknowledge, acknowledged] = useAcknowledgeDeliveriesMutation();
  const [open, setOpen] = useState<'resend' | 'acknowledge' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [requested, setRequested] = useState<ConsoleDocumentRequestDetailDto | null>(null);
  const resendAction = delivery.actions.find((action) => action.action === RESEND);
  const acknowledgeAction = delivery.actions.find((action) => action.action === ACKNOWLEDGE);
  const busy = resent.isLoading || acknowledged.isLoading;

  const onResend = async (reason: string) => {
    setNotice(null);
    const response = await resend({ id: delivery.id, reason });
    if ('data' in response && response.data) {
      setOpen(null);
      const attempts = response.data.attempts;
      const last = attempts.length > 0 ? attempts[attempts.length - 1] : undefined;
      setNotice(last?.succeeded ? 'The record was sent again.' : 'The college did not accept the record. See the attempts for the error.');
    }
  };

  const onAcknowledge = async () => {
    setNotice(null);
    const response = await acknowledge([delivery.id]);
    if ('data' in response && response.data) {
      setOpen(null);
      const skipped = response.data.skipped[0];
      setNotice(skipped ? skipped.reason : 'Acknowledged. The student now sees it as received by the college.');
    }
  };

  const actionButton = (state: typeof resendAction, label: string, onClick: () => void, primary: boolean) =>
    state ? (
      <button
        type="button"
        className={`btn ${primary ? 'btn-primary' : 'btn-outline-primary'}`}
        disabled={!state.allowed || busy}
        title={state.allowed ? undefined : (state.reason ?? undefined)}
        onClick={onClick}
      >
        {label}
      </button>
    ) : null;

  return (
    <>
      <PageHeader
        title={`Delivery for claim ${delivery.claimNumber}`}
        subtitle={
          <span className="d-flex flex-wrap align-items-center gap-2">
            <span>
              {actionLabel(delivery)} for {delivery.student.displayName} to {delivery.institution.shortName}
            </span>
            <StatusBadge status={delivery.status} />
          </span>
        }
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Deliveries', to: paths.deliveries },
          { label: delivery.claimNumber },
        ]}
        actions={
          <div className="d-flex flex-wrap gap-2">
            <RequestDocumentAction
              student={{ id: delivery.student.studentId, name: delivery.student.displayName }}
              onRequested={setRequested}
            />
            {actionButton(resendAction, 'Resend', () => setOpen('resend'), false)}
            {actionButton(acknowledgeAction, 'Acknowledge', () => setOpen('acknowledge'), true)}
          </div>
        }
      />
      {requested && <RequestSentNotice request={requested} />}
      {notice && (
        <p className="alert alert-info" role="status" aria-live="polite">
          {notice}
        </p>
      )}
      {acknowledgeAction?.allowed && (
        <p className="alert alert-info">
          This claim reached your admissions system. Acknowledge it and the student will see it as &quot;Received by
          college&quot; in their tracker.
        </p>
      )}

      <nav aria-label="Delivery" className="mb-4">
        <ul className="nav nav-tabs">
          {tabs.map((item) => (
            <li key={item.value} className="nav-item">
              <Link
                to={paths.delivery(delivery.id, item.value)}
                className={`nav-link ${tab === item.value ? 'active' : ''}`}
                aria-current={tab === item.value ? 'page' : undefined}
              >
                {item.label}
                {item.value === 'attempts' && (
                  <span className="badge text-bg-light border ms-2">{formatNumber(delivery.attemptCount)}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {tab === 'overview' && <OverviewTab delivery={delivery} />}
      {tab === 'payload' && <PayloadTab delivery={delivery} />}
      {tab === 'attempts' && <AttemptsTab delivery={delivery} />}
      {tab === 'history' && (
        <SectionCard title="History" description="Every change to this record and its attempts. Newest first.">
          <AuditTable entries={delivery.history} caption="Delivery history" />
        </SectionCard>
      )}

      {open === 'resend' && (
        <ReasonOffcanvas
          title={`Resend claim ${delivery.claimNumber}`}
          confirmLabel="Resend"
          busy={resent.isLoading}
          error={resent.error ? messageFor(resent.error) : undefined}
          onConfirm={(reason) => void onResend(reason)}
          onClose={() => setOpen(null)}
        >
          <p>
            The same record is sent to {delivery.institution.shortName} again as attempt {delivery.attemptCount + 1}. The
            reason is kept in the audit log.
          </p>
        </ReasonOffcanvas>
      )}
      {open === 'acknowledge' && (
        <ConfirmOffcanvas
          title={`Acknowledge claim ${delivery.claimNumber}`}
          confirmLabel="Acknowledge"
          busy={acknowledged.isLoading}
          error={acknowledged.error ? messageFor(acknowledged.error) : undefined}
          onConfirm={() => void onAcknowledge()}
          onClose={() => setOpen(null)}
        >
          <p className="mb-0">
            Confirm that your admissions system has this record. {delivery.student.displayName} will see the claim as
            received by {delivery.institution.shortName}.
          </p>
        </ConfirmOffcanvas>
      )}
    </>
  );
}

function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="row mb-0">
      {items.map(([label, value]) => (
        <div key={label} className="col-12 d-flex flex-wrap py-1">
          <dt className="col-sm-5 fw-semibold text-secondary">{label}</dt>
          <dd className="col-sm-7 mb-0">{value ?? <span className="text-secondary">None</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

function OverviewTab({ delivery }: { delivery: DeliveryDetailDto }) {
  return (
    <div className="row g-4">
      <div className="col-lg-6">
        <SectionCard title="Record">
          <Facts
            items={[
              ['Claim', <Link key="claim" to={paths.claim(delivery.claimNumber)}>{delivery.claimNumber}</Link>],
              ['Record', actionLabel(delivery)],
              ['Student', delivery.student.displayName],
              ['Program', delivery.programName],
              ['Housing', delivery.housingInterest ? (HOUSING_LABELS[delivery.housingInterest] ?? delivery.housingInterest) : null],
              ['Payload version', delivery.payloadVersion],
              ['Created', <DateText key="created" value={delivery.createdAt} />],
            ]}
          />
        </SectionCard>
      </div>
      <div className="col-lg-6">
        <SectionCard title="Sending">
          <Facts
            items={[
              ['College', delivery.institution.shortName],
              ['Channel', channelLabel(delivery.channelType)],
              ['Status', <StatusBadge key="status" status={delivery.status} />],
              ['Attempts', formatNumber(delivery.attemptCount)],
              ['Last attempt', delivery.lastAttemptAt ? <DateText key="last" value={delivery.lastAttemptAt} /> : 'Not sent yet'],
              ['Last error', delivery.lastError ? <span key="error" className="text-danger">{delivery.lastError}</span> : null],
              [
                'Acknowledged',
                delivery.acknowledgedAt ? (
                  <span key="ack">
                    <DateText value={delivery.acknowledgedAt} />
                    {delivery.acknowledgedBy && ` by ${delivery.acknowledgedBy}`}
                  </span>
                ) : (
                  'Not yet'
                ),
              ],
            ]}
          />
        </SectionCard>
      </div>
    </div>
  );
}

function PayloadTab({ delivery }: { delivery: DeliveryDetailDto }) {
  return (
    <SectionCard
      title="Payload"
      description={`The enrollment intent record exactly as sent (payload version ${delivery.payloadVersion}).`}
    >
      <pre
        className="bg-light border rounded p-3 mb-0 small"
        style={{ maxHeight: '32rem', overflow: 'auto' }}
        // A scrollable region must be reachable by keyboard (WCAG 2.1.1).
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        aria-label={`Payload of claim ${delivery.claimNumber}`}
      >
        <code>{JSON.stringify(delivery.payload, null, 2)}</code>
      </pre>
    </SectionCard>
  );
}

function AttemptsTab({ delivery }: { delivery: DeliveryDetailDto }) {
  if (delivery.attempts.length === 0) {
    return (
      <SectionCard title="Attempts">
        <p className="mb-0 text-secondary">This record has not been sent yet.</p>
      </SectionCard>
    );
  }

  return (
    <SectionCard title="Attempts" description="Each time the record was sent. Newest last.">
      <div className="table-responsive">
        <table className="table table-sm align-middle mb-0">
          <caption className="visually-hidden">Send attempts for claim {delivery.claimNumber}</caption>
          <thead>
            <tr>
              <th scope="col">Attempt</th>
              <th scope="col">When</th>
              <th scope="col">Result</th>
              <th scope="col" className="text-end">
                HTTP status
              </th>
              <th scope="col" className="text-end">
                Time taken
              </th>
              <th scope="col">Sent by</th>
              <th scope="col">Error or reason</th>
            </tr>
          </thead>
          <tbody>
            {delivery.attempts.map((attempt) => (
              <tr key={attempt.attemptNumber}>
                <td className="tabular-nums">{attempt.attemptNumber}</td>
                <td>
                  <DateText value={attempt.attemptedAt} />
                </td>
                <td>
                  <StatusBadge status={attempt.succeeded ? 'Delivered' : 'Failed'} label={attempt.succeeded ? 'Accepted' : 'Failed'} />
                </td>
                <td className="text-end tabular-nums">{attempt.httpStatus ?? ''}</td>
                <td className="text-end tabular-nums">{formatNumber(attempt.durationMs)} ms</td>
                <td>{attempt.triggeredBy === 'system' ? 'Automatic' : attempt.triggeredBy}</td>
                <td className="small">
                  {attempt.error && <span className="d-block text-danger">{attempt.error}</span>}
                  {attempt.resendReason && <span className="d-block">Resent: {attempt.resendReason}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}
