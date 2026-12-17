import { zodResolver } from '@hookform/resolvers/zod';
import { EditOffcanvas, FormAlert, ReasonField, type ReasonForm, reasonFormSchema } from '@mmf/shared';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';

const FORM_ID = 'reason-form';

export interface ReasonOffcanvasProps {
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  /** Turns the confirm button off, for example while the template still has problems. */
  blocked?: boolean;
  busy: boolean;
  error?: string;
  onConfirm: (reason: string) => void | Promise<void>;
  onClose: () => void;
}

/** Confirms an audited action (publish, retire, unlock, link) with the reason the audit log keeps. */
export function ReasonOffcanvas({
  title,
  children,
  confirmLabel,
  blocked = false,
  busy,
  error,
  onConfirm,
  onClose,
}: ReasonOffcanvasProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ReasonForm>({ resolver: zodResolver(reasonFormSchema), defaultValues: { reason: '' } });

  return (
    <EditOffcanvas
      open
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={busy || blocked} aria-busy={busy}>
            {confirmLabel}
          </button>
        </>
      }
    >
      {children}
      <FormAlert message={error} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(({ reason }) => onConfirm(reason))(event)}>
        <ReasonField error={errors.reason?.message} {...register('reason')} />
      </form>
    </EditOffcanvas>
  );
}
