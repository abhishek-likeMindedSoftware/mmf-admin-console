import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { isPreviewable } from './documentPreview';

export interface DocumentPreviewModalProps {
  title: string;
  contentType: string;
  /** The URL to load in the frame; null while it is being fetched. */
  src: string | null;
  loading: boolean;
  failed: boolean;
  onDownload: () => void;
  onClose: () => void;
}

/** A pop-up that shows one PDF or image in a frame, with Download. Escape and the backdrop close it; focus starts on Close. */
export function DocumentPreviewModal({ title, contentType, src, loading, failed, onDownload, onClose }: DocumentPreviewModalProps) {
  const titleId = useId();
  const closeButton = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      opener?.focus();
    };
  }, []);

  return createPortal(
    <>
      <div className="modal-backdrop fade show" />
      <div
        className="modal fade show d-block"
        role="presentation"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable" role="dialog" aria-modal="true" aria-labelledby={titleId}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title h5 text-break" id={titleId}>
                {title}
              </h2>
              <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
            </div>
            <div className="modal-body p-0" aria-live="polite">
              {loading && (
                <div className="p-4 text-center text-secondary">
                  <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                  Loading the file
                </div>
              )}
              {failed && (
                <p className="p-4 mb-0 text-danger" role="alert">
                  We could not open this file. Try again, or download it.
                </p>
              )}
              {!loading && !failed && !isPreviewable(contentType) && (
                <p className="p-4 mb-0 text-secondary">This kind of file cannot be shown here. Download it to open it.</p>
              )}
              {src && !failed && isPreviewable(contentType) && (
                <iframe title={title} src={src} className="w-100 border-0 d-block" style={{ height: '75vh' }} />
              )}
            </div>
            <div className="modal-footer">
              <button ref={closeButton} type="button" className="btn btn-outline-secondary" onClick={onClose}>
                Close
              </button>
              <button type="button" className="btn btn-primary" onClick={onDownload}>
                <i className="bi bi-download me-1" aria-hidden="true" />
                Download
              </button>
            </div>
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
}
