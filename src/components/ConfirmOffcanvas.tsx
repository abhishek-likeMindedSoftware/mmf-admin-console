import { EditOffcanvas, FormAlert } from '@mmf/shared';
import type { ReactNode } from 'react';

export interface ConfirmOffcanvasProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  busy: boolean;
  error?: string;
  onConfirm: () => void;
  onClose: () => void;
}

/** Confirms an action that needs no reason (publishing content): what happens, then Cancel or the action. */
export function ConfirmOffcanvas({
  title,
  children,
  confirmLabel,
  busy,
  error,
  onConfirm,
  onClose,
}: ConfirmOffcanvasProps) {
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
          <button type="button" className="btn btn-primary" disabled={busy} aria-busy={busy} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </>
      }
    >
      {children}
      <FormAlert message={error} />
    </EditOffcanvas>
  );
}
