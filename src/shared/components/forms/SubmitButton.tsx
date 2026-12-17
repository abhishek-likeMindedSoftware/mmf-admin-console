import { type ReactNode } from 'react';

export interface SubmitButtonProps {
  pending: boolean;
  children: ReactNode;
  /** Text while the request runs, such as "Signing in". */
  pendingLabel: string;
  className?: string;
  /** The id of the form to submit, for a button outside it (an offcanvas footer). */
  form?: string;
  /** Blocks submitting for another reason than a running request. */
  disabled?: boolean;
}

/** A submit button that shows progress and blocks a second submit while the request runs. */
export function SubmitButton({
  pending,
  children,
  pendingLabel,
  className = 'btn btn-primary w-100',
  form,
  disabled = false,
}: SubmitButtonProps) {
  return (
    <button type="submit" form={form} className={className} disabled={pending || disabled} aria-busy={pending}>
      {pending ? (
        <>
          <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}
