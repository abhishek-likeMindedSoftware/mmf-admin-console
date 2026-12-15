import { type ReactNode } from 'react';

export interface SubmitButtonProps {
  pending: boolean;
  children: ReactNode;
  /** Text while the request runs, such as "Signing in". */
  pendingLabel: string;
  className?: string;
}

/** A submit button that shows progress and blocks a second submit while the request runs. */
export function SubmitButton({
  pending,
  children,
  pendingLabel,
  className = 'btn btn-primary w-100',
}: SubmitButtonProps) {
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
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
