import type { ConsoleDocumentRequestDetailDto } from '@mmf/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { NewDocumentRequestOffcanvas } from './NewDocumentRequestOffcanvas';

export interface RequestDocumentActionProps {
  /** The student the page is about; the request is for them, so nobody types a SASID or picks a name. */
  student: { id: string; name: string };
  /** Called with the new request, so the page can say it was sent. */
  onRequested: (request: ConsoleDocumentRequestDetailDto) => void;
}

/** "Request a document" for the student on a claim or delivery page. Only for roles that may ask (the API checks again). */
export function RequestDocumentAction({ student, onRequested }: RequestDocumentActionProps) {
  const allowed = useCan();
  const [open, setOpen] = useState(false);
  if (!allowed('documentRequests.manage')) return null;

  return (
    <>
      <button type="button" className="btn btn-outline-primary" onClick={() => setOpen(true)}>
        <i className="bi bi-file-earmark-arrow-up me-1" aria-hidden="true" />
        Request a document
      </button>
      {open && (
        <NewDocumentRequestOffcanvas
          college={null}
          student={student}
          onCreated={(request) => {
            setOpen(false);
            onRequested(request);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

/** The confirmation shown on the page after a request is sent, with a link to it. */
export function RequestSentNotice({ request }: { request: ConsoleDocumentRequestDetailDto }) {
  return (
    <p className="alert alert-success" role="status" aria-live="polite">
      The document request was sent. The student sees it in their checklist.{' '}
      <Link to={paths.documentRequest(request.request.id)}>View the request</Link>
    </p>
  );
}
