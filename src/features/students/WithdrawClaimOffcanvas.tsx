import { zodResolver } from '@hookform/resolvers/zod';
import { EditOffcanvas, FormAlert, ReasonField, SelectField, useErrorMessage } from '@mmf/shared';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useLookupsQuery } from '@/api/adminApi';
import { useWithdrawClaimMutation } from '@/api/claimsApi';
import { WITHDRAW_REASON_CATEGORY, type WithdrawClaimForm, toWithdrawRequest, withdrawClaimSchema } from './student360';

const FORM_ID = 'withdraw-claim-form';

export interface WithdrawClaimOffcanvasProps {
  claimNumber: string;
  studentName: string;
  onClose: () => void;
}

/** Withdraw claim on Student 360 (Program Administrators): the student's offer is freed, they get a notice, and the college gets a withdrawal record. */
export function WithdrawClaimOffcanvas({ claimNumber, studentName, onClose }: WithdrawClaimOffcanvasProps) {
  const messageFor = useErrorMessage();
  const lookups = useLookupsQuery();
  const [withdraw, withdrawn] = useWithdrawClaimMutation();
  const options = useMemo(
    () =>
      (lookups.data?.choiceCategories.find((category) => category.code === WITHDRAW_REASON_CATEGORY)?.choices ?? []).map(
        (choice) => ({ value: choice.code, label: choice.label }),
      ),
    [lookups.data],
  );
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<WithdrawClaimForm>({
    resolver: zodResolver(withdrawClaimSchema),
    defaultValues: { reasonCode: '', reason: '' },
  });

  const submit = async (values: WithdrawClaimForm) => {
    const response = await withdraw({ claimNumber, body: toWithdrawRequest(values) });
    if (!('error' in response)) onClose();
  };

  return (
    <EditOffcanvas
      open
      title={`Withdraw claim ${claimNumber}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form={FORM_ID}
            className="btn btn-danger"
            disabled={withdrawn.isLoading || options.length === 0}
            aria-busy={withdrawn.isLoading}
          >
            Withdraw claim
          </button>
        </>
      }
    >
      <p>
        {studentName}&apos;s claim is withdrawn for them. Their offer is freed, they get an in-app message, and the college
        is sent a withdrawal record. This cannot be undone; the student can claim again while the window is open.
      </p>
      <FormAlert
        message={
          withdrawn.error
            ? messageFor(withdrawn.error)
            : lookups.error
              ? messageFor(lookups.error)
              : !lookups.isLoading && options.length === 0
                ? 'No withdraw reasons are active. Add one in Lookups first.'
                : undefined
        }
      />
      <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(submit)(event)}>
        <SelectField
          label="Withdraw reason"
          placeholder="Choose a reason"
          options={options}
          error={errors.reasonCode?.message}
          {...register('reasonCode')}
        />
        <ReasonField error={errors.reason?.message} {...register('reason')} />
      </form>
    </EditOffcanvas>
  );
}
