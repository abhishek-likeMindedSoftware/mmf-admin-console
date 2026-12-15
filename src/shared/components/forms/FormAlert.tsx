import { type ReactNode } from 'react';

export interface FormAlertProps {
  /** Nothing is shown while empty; the live region stays in place so a new message is announced. */
  message?: ReactNode;
  tone?: 'danger' | 'success' | 'info';
}

/** A form-level message, announced politely (CLAUDE.md: errors use aria-live="polite"). */
export function FormAlert({ message, tone = 'danger' }: FormAlertProps) {
  return (
    <div aria-live="polite" aria-atomic="true">
      {message && <div className={`alert alert-${tone} mb-3`}>{message}</div>}
    </div>
  );
}
