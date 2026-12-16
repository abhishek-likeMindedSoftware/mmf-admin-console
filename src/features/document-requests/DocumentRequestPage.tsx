import {
  type ActionStateDto,
  type ConsoleDocumentRequestDetailDto,
  DateText,
  EmptyState,
  ErrorState,
  FormAlert,
  LoadingPlaceholder,
  PageHeader,
  SectionCard,
  StatusBadge,
  type StudentDocumentDto,
  toApiError,
  useErrorMessage,
} from '@mmf/shared';
import { type ReactNode, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  downloadStudentDocument,
  useAcceptDocumentMutation,
  useDocumentRequestQuery,
  useReturnDocumentMutation,
} from '@/api/documentRequestsApi';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { ConfirmOffcanvas } from '@/components/ConfirmOffcanvas';
import { ReasonOffcanvas } from '@/components/ReasonOffcanvas';
import { ACCEPT, RETURN, fileSize } from './documentRequests';

/** `/document-requests/:id` One request: what was asked, every file the student sent, and Accept or Return. */
export function DocumentRequestPage() {
  const { id = '' } = useParams();
  const request = useDocumentRequestQuery(id);

  if (request.isLoading) return <LoadingPlaceholder label="Loading the request" lines={8} />;
  if (request.error || !request.data) return <ErrorState error={request.error} onRetry={() => void request.refetch()} />;
  return <DocumentRequest detail={request.data} />;
}

function DocumentRequest({ detail }: { detail: ConsoleDocumentRequestDetailDto }) {
  const { request, uploads, actions } = detail;
  const can = useCan();
  const messageFor = useErrorMessage();
  const [accept, accepted] = useAcceptDocumentMutation();
  const [returnIt, returned] = useReturnDocumentMutation();
  const [open, setOpen] = useState<'accept' | 'return' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const acceptAction = actions.find((action) => action.action === ACCEPT);
  const returnAction = actions.find((action) => action.action === RETURN);
  const busy = accepted.isLoading || returned.isLoading;

  const onAccept = async () => {
    setNotice(null);
    const response = await accept(request.id);
    if (response.data) {
      setOpen(null);
      setNotice('Accepted. The student sees the document as all set.');
    }
  };

  const onReturn = async (reason: string) => {
    setNotice(null);
    const response = await returnIt({ id: request.id, reason });
    if (response.data) {
      setOpen(null);
      setNotice('Sent back. The student sees your reason and can upload the document again.');
    }
  };

  const actionButton = (state: ActionStateDto | undefined, label: string, onClick: () => void, primary: boolean) =>
    state ? (
      <button
        type="button"
        className={`btn ${primary ? 'btn-primary' : 'btn-outline-danger'}`}
        disabled={!state.allowed || busy}
        title={state.allowed ? undefined : (state.reason ?? undefined)}
        onClick={onClick}
      >
        {label}
      </button>
    ) : null;

  return (
    <>
      <PageHeader
        title={request.title}
        subtitle={
          <span className="d-flex flex-wrap align-items-center gap-2">
            <span>
              Asked of {request.studentName} by {request.requestedBy}
            </span>
            <StatusBadge status={request.status} />
          </span>
        }
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          ...(can('documentRequests.manage') ? [{ label: 'Document Requests', to: paths.documentRequests }] : []),
          { label: request.title },
        ]}
        actions={
          <div className="d-flex flex-wrap gap-2">
            {actionButton(returnAction, 'Send back', () => setOpen('return'), false)}
            {actionButton(acceptAction, 'Accept', () => setOpen('accept'), true)}
          </div>
        }
      />
      {notice && (
        <p className="alert alert-success" role="status" aria-live="polite">
          {notice}
        </p>
      )}

      <div className="row g-4">
        <div className="col-lg-5">
          <SectionCard title="Request">
            <Facts
              items={[
                [
                  'Student',
                  can('students.view') ? (
                    <Link to={paths.student(request.studentId)}>{request.studentName}</Link>
                  ) : (
                    request.studentName
                  ),
                ],
                ['Requested by', request.requestedBy],
                ['Requested', <DateText key="requested" value={request.requestedAt} />],
                ['Needed by', request.dueDate ? <DateText key="due" value={request.dueDate} format="date" /> : null],
                ['What to send', request.instructions],
                ['Reviewed', request.reviewedAt ? <Reviewed key="reviewed" at={request.reviewedAt} by={request.reviewedBy} /> : null],
                ['Reason sent back', request.status === 'Returned' ? request.returnReason : null],
              ]}
            />
          </SectionCard>
        </div>
        <div className="col-lg-7">
          <SectionCard
            title="Uploaded files"
            description="Newest first. Each file opens through the console, and every open is kept in the audit log."
          >
            <Uploads uploads={uploads} />
          </SectionCard>
        </div>
      </div>

      {open === 'accept' && (
        <ConfirmOffcanvas
          title={`Accept ${request.title}`}
          confirmLabel="Accept"
          busy={accepted.isLoading}
          error={accepted.error ? messageFor(accepted.error) : undefined}
          onConfirm={() => void onAccept()}
          onClose={() => setOpen(null)}
        >
          <p className="mb-0">
            The newest file is accepted. {request.studentName} gets a notice, and the file can no longer be removed.
          </p>
        </ConfirmOffcanvas>
      )}
      {open === 'return' && (
        <ReasonOffcanvas
          title={`Send back ${request.title}`}
          confirmLabel="Send back"
          busy={returned.isLoading}
          error={returned.error ? messageFor(returned.error) : undefined}
          onConfirm={(reason) => void onReturn(reason)}
          onClose={() => setOpen(null)}
        >
          <p>{request.studentName} sees this reason with the request and can upload the document again.</p>
        </ReasonOffcanvas>
      )}
    </>
  );
}

function Reviewed({ at, by }: { at: string; by: string | null }) {
  return (
    <>
      <DateText value={at} />
      {by && <span className="text-secondary"> by {by}</span>}
    </>
  );
}

function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="row mb-0">
      {items.map(([label, value]) => (
        <div key={label} className="col-12 d-flex flex-wrap py-1">
          <dt className="col-sm-5 fw-semibold text-secondary">{label}</dt>
          <dd className="col-sm-7 mb-0">{value ?? <span className="text-secondary">None</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

function Uploads({ uploads }: { uploads: StudentDocumentDto[] }) {
  const messageFor = useErrorMessage();
  const [error, setError] = useState<unknown>(null);
  const [opening, setOpening] = useState<string | null>(null);

  if (uploads.length === 0) {
    return <EmptyState icon="bi-file-earmark-arrow-up" title="Nothing uploaded yet" description="The student's files show up here." />;
  }

  const open = async (upload: StudentDocumentDto) => {
    setError(null);
    setOpening(upload.id);
    try {
      await downloadStudentDocument(upload.id, upload.fileName);
    } catch (failure) {
      setError(toApiError(failure));
    } finally {
      setOpening(null);
    }
  };

  return (
    <>
      <FormAlert message={error ? messageFor(error) : undefined} />
      <ul className="list-group list-group-flush">
        {uploads.map((upload, index) => (
          <li key={upload.id} className="list-group-item d-flex flex-wrap align-items-center gap-3 px-0">
            <i className="bi bi-file-earmark-text fs-4 text-secondary" aria-hidden="true" />
            <div className="flex-grow-1">
              <span className="d-block fw-semibold text-break">
                {upload.fileName}
                {index === 0 && uploads.length > 1 && <span className="badge text-bg-light border ms-2">Newest</span>}
              </span>
              <span className="d-block small text-secondary">
                <DateText value={upload.uploadedAt} />, {fileSize(upload.sizeBytes)}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-outline-primary"
              disabled={opening !== null}
              aria-busy={opening === upload.id}
              aria-label={`Download ${upload.fileName}`}
              onClick={() => void open(upload)}
            >
              <i className="bi bi-download me-1" aria-hidden="true" />
              Download
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
