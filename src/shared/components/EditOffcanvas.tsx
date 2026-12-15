import { type ReactNode, type RefObject, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '../hooks/useFocusTrap';

export interface EditOffcanvasProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Sticky footer, usually Cancel and Save. */
  footer?: ReactNode;
  /** Pixel width on wide screens (the console uses 560). */
  width?: number;
  /** The field to focus when it opens; defaults to the first focusable element. */
  initialFocus?: RefObject<HTMLElement | null>;
}

/**
 * The only add and edit container. A modal panel from the right: focus is trapped inside, Escape and the backdrop close
 * it, and focus returns to the control that opened it.
 */
export function EditOffcanvas({
  open,
  title,
  onClose,
  children,
  footer,
  width = 560,
  initialFocus,
}: EditOffcanvasProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useFocusTrap(panelRef, open, { onEscape: onClose, initialFocus });

  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <>
      <div className="offcanvas-backdrop fade show" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        className="offcanvas offcanvas-end show d-flex flex-column"
        style={{ width: `min(${width}px, 100vw)` }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="offcanvas-header border-bottom">
          <h2 id={titleId} className="offcanvas-title h5 mb-0">
            {title}
          </h2>
          <button type="button" className="btn-close mmf-icon-button" aria-label="Close" onClick={onClose} />
        </div>
        <div className="offcanvas-body flex-grow-1">{children}</div>
        {footer && <div className="border-top p-3 d-flex justify-content-end gap-2 bg-white">{footer}</div>}
      </div>
    </>,
    document.body,
  );
}
