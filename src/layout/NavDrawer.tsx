import { type ReactNode, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '@mmf/shared';
import { APP_NAME, PRODUCT_NAME } from '@/config/env';

export interface NavDrawerProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** Below 1024px the navigation opens as a drawer: focus is trapped, Escape closes it and returns focus to the menu button. */
export function NavDrawer({ open, onClose, children }: NavDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useFocusTrap(panelRef, open, { onEscape: onClose });

  if (!open) return null;

  return createPortal(
    <>
      <div className="offcanvas-backdrop fade show" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        className="offcanvas offcanvas-start show mmf-nav-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation"
        tabIndex={-1}
      >
        <div className="mmf-nav-drawer-header">
          <span className="mmf-brand">
            {PRODUCT_NAME} · {APP_NAME}
          </span>
          <button type="button" className="btn-close mmf-icon-button" aria-label="Close navigation" onClick={onClose} />
        </div>
        <nav aria-label="Console" className="mmf-nav-drawer-body">
          {children}
        </nav>
      </div>
    </>,
    document.body,
  );
}
