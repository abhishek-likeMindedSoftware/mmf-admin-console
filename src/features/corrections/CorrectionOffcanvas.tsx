import { zodResolver } from '@hookform/resolvers/zod';
import {
  type CorrectionDto,
  DateText,
  EditOffcanvas,
  FormAlert,
  ReasonField,
  type ReasonForm,
  StatusBadge,
  reasonFormSchema,
  useErrorMessage,
} from '@mmf/shared';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { useApproveCorrectionMutation, useRejectCorrectionMutation } from '@/api/correctionsApi';
import { paths } from '@/app/paths';
import { findAction } from '@/features/work-queue/workQueue';
import { isOpenCorrection } from './corrections';

const FORM_ID = 'correction-form';

export interface CorrectionOffcanvasProps {
  correction: CorrectionDto;
  onClose: () => void;
}

/**
 * The full request with Approve and Reject (DHE_CONSOLE_PLAN.md section 11, `/corrections`). Both need a resolution note,
 * which the student sees on a rejection and the audit log keeps. A resolved request opens read-only.
 */
export function CorrectionOffcanvas({ correction, onClose }: CorrectionOffcanvasProps) {
  const messageFor = useErrorMessage();
  const [approve, approved] = useApproveCorrectionMutation();
  const [reject, rejected] = useRejectCorrectionMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ReasonForm>({ resolver: zodResolver(reasonFormSchema), defaultValues: { reason: '' } });

  const open = isOpenCorrection(correction);
  const approveState = findAction(correction.actions, 'Approve');
  const rejectState = findAction(correction.actions, 'Reject');
  const busy = approved.isLoading || rejected.isLoading;
  const error = approved.error ?? rejected.error;

  const run = (action: typeof approve) =>
    handleSubmit(({ reason }) => {
      void action({ id: correction.id, body: { resolutionNote: reason.trim() } }).then((response) => {
        if (!('error' in response)) onClose();
      });
    });

  const button = (label: string, state: typeof approveState, action: typeof approve, style: string) =>
    state && (
      <button
        type="button"
        className={`btn ${style}`}
        disabled={!state.allowed || busy}
        title={state.allowed ? undefined : (state.reason ?? undefined)}
        aria-busy={busy}
        onClick={(event) => void run(action)(event)}
      >
        {label}
      </button>
    );

  return (
    <EditOffcanvas
      open
      title={`${correction.fieldLabel} for ${correction.student.displayName}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            {open ? 'Cancel' : 'Close'}
          </button>
          {open && button('Reject', rejectState, reject, 'btn-outline-danger')}
          {open && button('Approve', approveState, approve, 'btn-primary')}
        </>
      }
    >
      <dl className="row small">
        <dt className="col-5">Student</dt>
        <dd className="col-7">
          <Link to={paths.student(correction.student.studentId, 'corrections')}>{correction.student.displayName}</Link>
          <span className="d-block text-secondary">SASID ending {correction.student.sasidLast4}</span>
        </dd>
        <dt className="col-5">Status</dt>
        <dd className="col-7">
          <StatusBadge status={correction.status} />
        </dd>
        <dt className="col-5">On the record</dt>
        <dd className="col-7 text-break">{correction.currentValue || <span className="text-secondary">Blank</span>}</dd>
        <dt className="col-5">Requested</dt>
        <dd className="col-7 text-break fw-semibold">{correction.requestedValue}</dd>
        <dt className="col-5">Student's reason</dt>
        <dd className="col-7 text-break">{correction.reason}</dd>
        <dt className="col-5">Document</dt>
        <dd className="col-7 text-break">
          {correction.supportingDocument?.fileName ?? <span className="text-secondary">None attached</span>}
        </dd>
        <dt className="col-5">Submitted</dt>
        <dd className="col-7">
          <DateText value={correction.submittedAt} />
        </dd>
        {correction.workItemNumber && correction.workItemId && (
          <>
            <dt className="col-5">Work item</dt>
            <dd className="col-7">
              <Link to={paths.workItem(correction.workItemId)}>{correction.workItemNumber}</Link>
            </dd>
          </>
        )}
      </dl>

      {open ? (
        <>
          <p className="small">
            Approve writes the requested value to the student's record. Reject leaves the record as it is. Either way the
            work item is resolved and the student gets a message; a rejection includes your note. Offers do not change.
          </p>
          <FormAlert message={error ? messageFor(error) : undefined} />
          <form id={FORM_ID} noValidate onSubmit={(event) => event.preventDefault()}>
            <ReasonField
              label="Resolution note"
              hint="The student sees it if you reject. Kept in the audit log. 10 to 500 characters."
              error={errors.reason?.message}
              {...register('reason')}
            />
          </form>
        </>
      ) : (
        <div className="alert alert-light border mb-0">
          <p className="fw-semibold mb-1">
            {correction.status === 'Approved' ? 'Approved' : 'Rejected'}
            {correction.reviewedAt && (
              <>
                {' '}
                <DateText value={correction.reviewedAt} />
              </>
            )}
            {correction.reviewedBy && ` by ${correction.reviewedBy}`}
          </p>
          <p className="mb-0">{correction.resolutionNote}</p>
        </div>
      )}
    </EditOffcanvas>
  );
}
