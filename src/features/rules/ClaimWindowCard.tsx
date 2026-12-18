import {
  BusyIndicator,
  DateText,
  ErrorState,
  FormAlert,
  SectionCard,
  ToneBadge,
  useErrorMessage,
} from '@mmf/shared';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useReminderStatusQuery, useSendRemindersMutation } from '@/api/settingsApi';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { ConfirmOffcanvas } from '@/components/ConfirmOffcanvas';

const students = (count: number) => `${String(count)} ${count === 1 ? 'student' : 'students'}`;

/**
 * The claim window of the current term, the deadline reminders and where the claim wording is edited (stories DA-141 and DA-142).
 * The dates belong to the term, so they are changed in Reference Data and only shown here; the reminder switch and days are
 * Program Settings below. Sending the reminders is an action of its own (there is no background worker yet).
 */
export function ClaimWindowCard() {
  const status = useReminderStatusQuery();
  const [send, sending] = useSendRemindersMutation();
  const can = useCan();
  const messageFor = useErrorMessage();
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<string>();
  const data = status.data;

  const confirm = async () => {
    setNotice(undefined);
    const response = await send();
    if ('error' in response) return;
    setConfirming(false);
    const { sent, remaining } = response.data;
    setNotice(
      sent === 0
        ? 'Nobody needed a reminder.'
        : `Sent the reminder to ${students(sent)}.${remaining > 0 ? ` ${students(remaining)} still waiting: send again to continue.` : ''}`,
    );
  };

  if (status.isLoading) return <BusyIndicator label="Loading the claim window" />;
  if (!data) return <ErrorState error={status.error} onRetry={() => void status.refetch()} />;

  const reminderState = !data.enabled
    ? { tone: 'secondary' as const, label: 'Reminders off' }
    : data.dueToday
      ? { tone: 'warning' as const, label: 'Reminder due today' }
      : { tone: 'success' as const, label: 'Reminders on' };

  return (
    <div className="row g-4 mb-4">
      <div className="col-12 col-xl-6">
        <SectionCard
          title="Claim window"
          description={data.termName ? `${data.termName}. Students claim a spot between these dates (Eastern Time).` : 'There is no current term.'}
          className="h-100"
          footer={
            <Link to={paths.reference('terms')} className="btn btn-outline-primary">
              Change the dates in Terms
            </Link>
          }
        >
          <dl className="row mb-0">
            <dt className="col-sm-5">Claims open</dt>
            <dd className="col-sm-7">
              <DateText value={data.opensAt} />
            </dd>
            <dt className="col-sm-5">Claim deadline</dt>
            <dd className="col-sm-7">
              <DateText value={data.deadlineAt} />
            </dd>
            <dt className="col-sm-5">Withdraw or change until</dt>
            <dd className="col-sm-7 mb-0">
              <DateText value={data.withdrawDeadlineAt} />
            </dd>
          </dl>
        </SectionCard>
      </div>

      <div className="col-12 col-xl-6">
        <SectionCard
          title="Deadline reminders"
          description="Students who have not claimed get a portal notice and an email on each reminder day, unless they turned the email off."
          className="h-100"
          headerActions={<ToneBadge tone={reminderState.tone} label={reminderState.label} />}
        >
          <FormAlert tone="success" message={notice} />
          <dl className="row mb-3">
            <dt className="col-sm-5">Reminder days</dt>
            <dd className="col-sm-7">{data.reminderDays.length > 0 ? data.reminderDays.join(', ') : 'None'}</dd>
            <dt className="col-sm-5">Days to the deadline</dt>
            <dd className="col-sm-7">{data.daysLeft === null ? 'The claim window is not open' : data.daysLeft}</dd>
            <dt className="col-sm-5">Last reminder sent</dt>
            <dd className="col-sm-7 mb-0">
              <DateText value={data.lastSentAt} empty="Not sent yet" />
            </dd>
          </dl>
          {can('rules.manage') && (
            <>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!data.dueToday || data.pendingCount === 0}
                onClick={() => {
                  setNotice(undefined);
                  setConfirming(true);
                }}
              >
                Send due reminders now
              </button>
              <p className="form-text mb-0">
                {!data.enabled
                  ? 'Turn on "Send deadline reminders" below first.'
                  : !data.dueToday
                    ? 'Today is not a reminder day.'
                    : `${students(data.pendingCount)} waiting for today's reminder.`}
              </p>
            </>
          )}
        </SectionCard>
      </div>

      <div className="col-12">
        <SectionCard
          title="Claim wording"
          description="The text students read when they claim and the confirmation they see is content, so it changes without a release. Publishing a version records who approved it and when."
          footer={
            can('content.view') && (
              <div className="d-flex flex-wrap gap-2">
                <Link to={paths.content('acknowledgments')} className="btn btn-outline-primary">
                  Claim agreements
                </Link>
                <Link to={paths.content('blocks')} className="btn btn-outline-primary">
                  Confirmation and next steps
                </Link>
              </div>
            )
          }
        >
          <p className="mb-0">One active claim per student is enforced by the program and the database, so a second claim is refused until the first is withdrawn.</p>
        </SectionCard>
      </div>

      {confirming && (
        <ConfirmOffcanvas
          title="Send deadline reminders"
          confirmLabel="Send reminders"
          busy={sending.isLoading}
          error={sending.error ? messageFor(sending.error) : undefined}
          onConfirm={() => void confirm()}
          onClose={() => setConfirming(false)}
        >
          <p>
            This sends today&apos;s reminder to {students(data.pendingCount)} who have not claimed a spot. Each student gets a portal notice,
            and an email unless they turned deadline emails off. Nobody gets the same day&apos;s reminder twice.
          </p>
        </ConfirmOffcanvas>
      )}
    </div>
  );
}
