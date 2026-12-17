import { type StudentDocumentDto, toApiError, useErrorMessage } from '@mmf/shared';
import { useEffect, useRef, useState } from 'react';
import { downloadStudentDocument, viewStudentDocument } from '@/api/documentRequestsApi';
import type { FileSource } from '@/api/fileDownload';
import { DocumentPreviewModal } from './DocumentPreviewModal';
import { isPreviewable } from './documentPreview';

type DocumentFile = Pick<StudentDocumentDto, 'id' | 'fileName' | 'contentType'>;

/**
 * The View and Download icon buttons for one student file. View opens the file in a pop-up frame (PDF or image); Download
 * saves it. Both ask the API for a short-lived SAS link, and the API audits each open. A failure shows under the buttons.
 */
export function DocumentActions({ document }: { document: DocumentFile }) {
  const messageFor = useErrorMessage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<{ src: string | null; loading: boolean; failed: boolean } | null>(null);
  const source = useRef<FileSource | null>(null);
  // A close while the link is still loading must not show the file afterwards.
  const attempt = useRef(0);

  const release = () => {
    source.current?.release();
    source.current = null;
  };
  useEffect(() => () => release(), []);

  const view = async () => {
    const mine = ++attempt.current;
    setError(null);
    setViewing({ src: null, loading: true, failed: false });
    try {
      const opened = await viewStudentDocument(document.id, document.fileName);
      if (mine !== attempt.current) {
        opened.release();
        return;
      }
      release();
      source.current = opened;
      setViewing({ src: opened.url, loading: false, failed: false });
    } catch {
      if (mine === attempt.current) setViewing({ src: null, loading: false, failed: true });
    }
  };

  const close = () => {
    attempt.current += 1;
    release();
    setViewing(null);
  };

  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      await downloadStudentDocument(document.id, document.fileName);
    } catch (failure) {
      setError(messageFor(toApiError(failure)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <span className="d-inline-flex gap-1">
        {isPreviewable(document.contentType) && (
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            aria-label={`View ${document.fileName}`}
            title="View"
            onClick={() => void view()}
          >
            <i className="bi bi-eye" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className="btn btn-sm btn-outline-primary"
          disabled={busy}
          aria-busy={busy}
          aria-label={`Download ${document.fileName}`}
          title="Download"
          onClick={() => void download()}
        >
          <i className="bi bi-download" aria-hidden="true" />
        </button>
      </span>
      {error && (
        <span className="d-block small text-danger" role="alert">
          {error}
        </span>
      )}
      {viewing && (
        <DocumentPreviewModal
          title={document.fileName}
          contentType={document.contentType}
          src={viewing.src}
          loading={viewing.loading}
          failed={viewing.failed}
          onDownload={() => void download()}
          onClose={close}
        />
      )}
    </>
  );
}
