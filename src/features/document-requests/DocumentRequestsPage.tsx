import {
  type ConsoleDocumentRequestDto,
  DateText,
  EmptyState,
  ErrorState,
  FormAlert,
  LoadingPlaceholder,
  PageHeader,
  SectionCard,
  StatusBadge,
  useErrorMessage,
} from '@mmf/shared';
import { useState } from 'react';
import { apiClient } from '@/api/client';
import {
  useAcceptDocumentMutation,
  useCreateDocumentRequestMutation,
  useDocumentRequestsQuery,
  useReturnDocumentMutation,
} from '@/api/documentRequestsApi';
import { DocumentRequestRoutes } from '@/api/routes';
import { paths } from '@/app/paths';

/** Opens the uploaded file through the API client so the bearer token is sent (a plain link would not carry it). */
async function openFile(id: string, fileName: string) {
  const res = await apiClient.http.get<Blob>(DocumentRequestRoutes.file(id), { responseType: 'blob' });
  const url = URL.createObjectURL(res.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** `/document-requests` Ask a student for a document, then accept or return what they upload. */
export function DocumentRequestsPage() {
  const requests = useDocumentRequestsQuery();
  return (
    <>
      <PageHeader
        title="Document Requests"
        subtitle="Ask a student for a document. When they upload it, open it and accept it, or send it back with a reason."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Document Requests' }]}
      />
      <NewRequest />
      {requests.isLoading ? (
        <LoadingPlaceholder label="Loading the requests" lines={6} />
      ) : requests.error || !requests.data ? (
        <ErrorState error={requests.error} onRetry={() => void requests.refetch()} />
      ) : (
        <RequestList requests={requests.data} />
      )}
    </>
  );
}

function NewRequest() {
  const messageFor = useErrorMessage();
  const [create, creating] = useCreateDocumentRequestMutation();
  const [sasid, setSasid] = useState('');
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [done, setDone] = useState(false);

  const submit = async () => {
    setDone(false);
    const result = await create({ sasid, title, instructions: instructions || undefined, dueDate: dueDate || undefined }).unwrap().catch(() => null);
    if (result) {
      setDone(true);
      setSasid('');
      setTitle('');
      setInstructions('');
      setDueDate('');
    }
  };

  return (
    <SectionCard title="Ask a student for a document" className="mb-3">
      <div className="row g-3">
        <div className="col-md-3">
          <label htmlFor="dr-sasid" className="form-label fw-semibold">
            Student's SASID
          </label>
          <input id="dr-sasid" className="form-control" inputMode="numeric" maxLength={10} value={sasid} onChange={(e) => setSasid(e.target.value)} />
        </div>
        <div className="col-md-5">
          <label htmlFor="dr-title" className="form-label fw-semibold">
            Document
          </label>
          <input id="dr-title" className="form-control" maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Final high school transcript" />
        </div>
        <div className="col-md-4">
          <label htmlFor="dr-due" className="form-label fw-semibold">
            Needed by (optional)
          </label>
          <input id="dr-due" className="form-control" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
        <div className="col-12">
          <label htmlFor="dr-instructions" className="form-label fw-semibold">
            What to send (optional)
          </label>
          <textarea id="dr-instructions" className="form-control" rows={2} maxLength={500} value={instructions} onChange={(e) => setInstructions(e.target.value)} />
        </div>
      </div>
      <FormAlert message={creating.error ? messageFor(creating.error) : done ? 'The request was sent. The student sees it in their checklist and documents.' : undefined} tone={creating.error ? 'danger' : 'success'} />
      <button type="button" className="btn btn-primary mt-2" disabled={creating.isLoading || !title.trim() || sasid.length !== 10} onClick={() => void submit()}>
        {creating.isLoading ? 'Sending...' : 'Send request'}
      </button>
    </SectionCard>
  );
}

function RequestList({ requests }: { requests: ConsoleDocumentRequestDto[] }) {
  if (requests.length === 0) {
    return (
      <SectionCard title="Requests">
        <EmptyState icon="bi-file-earmark-text" title="No requests yet" description="Documents you ask students for show up here." />
      </SectionCard>
    );
  }
  return (
    <SectionCard title={`Requests (${requests.length})`}>
      <div className="table-responsive">
        <table className="table align-middle mb-0">
          <thead>
            <tr>
              <th scope="col">Student</th>
              <th scope="col">Document</th>
              <th scope="col">Asked by</th>
              <th scope="col">Needed by</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <Row key={r.id} request={r} />
            ))}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}

function Row({ request: r }: { request: ConsoleDocumentRequestDto }) {
  const messageFor = useErrorMessage();
  const [accept, accepting] = useAcceptDocumentMutation();
  const [returnIt, returning] = useReturnDocumentMutation();
  const [reason, setReason] = useState<string | null>(null);
  const error = accepting.error ?? returning.error;

  return (
    <tr>
      <td>
        <div className="fw-semibold">{r.studentName}</div>
        <div className="small text-secondary">SASID ending {r.sasidLast4}</div>
      </td>
      <td>
        <div>{r.title}</div>
        {r.returnReason && <div className="small text-secondary">Sent back: {r.returnReason}</div>}
        {error && <div className="small text-danger">{messageFor(error)}</div>}
        {reason !== null && (
          <div className="mt-2">
            <label htmlFor={`why-${r.id}`} className="form-label small fw-semibold">
              Why is it being sent back?
            </label>
            <textarea id={`why-${r.id}`} className="form-control form-control-sm mb-1" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
            <button
              type="button"
              className="btn btn-sm btn-danger me-1"
              disabled={returning.isLoading || reason.trim().length < 10}
              onClick={async () => {
                const done = await returnIt({ id: r.id, reason }).unwrap().catch(() => null);
                if (done) setReason(null);
              }}
            >
              Send back
            </button>
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setReason(null)}>
              Cancel
            </button>
          </div>
        )}
      </td>
      <td>{r.requestedBy}</td>
      <td>
        <DateText value={r.dueDate} format="date" empty="No date" />
      </td>
      <td>
        <StatusBadge status={r.status} />
      </td>
      <td className="text-end text-nowrap">
        {r.uploadedFileName && (
          <button type="button" className="btn btn-sm btn-outline-primary me-1" onClick={() => void openFile(r.id, r.uploadedFileName ?? 'document')}>
            Open file
          </button>
        )}
        {r.canReview && reason === null && (
          <>
            <button type="button" className="btn btn-sm btn-success me-1" disabled={accepting.isLoading} onClick={() => void accept(r.id)}>
              Accept
            </button>
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setReason('')}>
              Send back
            </button>
          </>
        )}
      </td>
    </tr>
  );
}
