import {
  type ConsoleDocumentRequestDto,
  type ConsoleThreadDto,
  type CorrectionDto,
  DateText,
  EmptyState,
  ErrorState,
  LoadingPlaceholder,
  SectionCard,
  type StudentDocumentDto,
  StatusBadge,
  type TaskDto,
  formatDate,
  humanize,
  toApiError,
  useErrorMessage,
} from '@mmf/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { downloadStudentDocument } from '@/api/documentRequestsApi';
import {
  useStudentCorrectionsQuery,
  useStudentMessagesQuery,
  useStudentTasksDocumentsQuery,
} from '@/api/studentsApi';
import { paths } from '@/app/paths';
import { CorrectionOffcanvas } from '@/features/corrections/CorrectionOffcanvas';

// The Student 360 Tasks and documents, Messages and Corrections tabs (DHE_CONSOLE_PLAN.md section 11, C4). Each reads
// one tab endpoint; opening a tab marks nothing read for the student.

export function TasksDocumentsTab({ studentId }: { studentId: string }) {
  const tab = useStudentTasksDocumentsQuery(studentId);
  if (tab.isLoading) return <LoadingPlaceholder label="Loading the tasks and documents" lines={6} />;
  if (tab.error || !tab.data) return <ErrorState error={tab.error} onRetry={() => void tab.refetch()} />;
  const { tasks, documents, requests } = tab.data;
  return (
    <div className="row g-4">
      <div className="col-12">
        <SectionCard title="Checklist" description="The tasks the student sees, in checklist order.">
          {tasks.length === 0 ? (
            <EmptyState title="No tasks yet" icon="bi-list-check" />
          ) : (
            <TasksTable tasks={tasks} />
          )}
        </SectionCard>
      </div>
      <div className="col-12 col-xl-6">
        <SectionCard
          title="Document requests"
          description="What staff asked the student to upload."
          headerActions={
            <Link className="btn btn-outline-secondary btn-sm" to={paths.documentRequests}>
              All requests
            </Link>
          }
        >
          {requests.length === 0 ? (
            <EmptyState title="No document requests" icon="bi-file-earmark-arrow-up" />
          ) : (
            <RequestsTable requests={requests} />
          )}
        </SectionCard>
      </div>
      <div className="col-12 col-xl-6">
        <SectionCard title="Documents" description="Files on the student's record, newest first.">
          {documents.length === 0 ? (
            <EmptyState title="No documents" icon="bi-file-earmark" />
          ) : (
            <DocumentsTable documents={documents} />
          )}
        </SectionCard>
      </div>
    </div>
  );
}

function TasksTable({ tasks }: { tasks: TaskDto[] }) {
  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0">
        <caption className="visually-hidden">Checklist</caption>
        <thead>
          <tr>
            <th scope="col">Task</th>
            <th scope="col">Stage</th>
            <th scope="col">Due</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id}>
              <td>
                {task.title}
                {task.institutionShortName && (
                  <span className="d-block small text-secondary">{task.institutionShortName}</span>
                )}
              </td>
              <td>{humanize(task.stage)}</td>
              <td className="small">
                {task.dueDate ? formatDate(task.dueDate) : <span className="text-secondary">None</span>}
              </td>
              <td>
                <span className="d-flex flex-wrap gap-1">
                  <StatusBadge status={task.status} />
                  {task.isOverdue && <StatusBadge status="Overdue" />}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RequestsTable({ requests }: { requests: ConsoleDocumentRequestDto[] }) {
  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0">
        <caption className="visually-hidden">Document requests</caption>
        <thead>
          <tr>
            <th scope="col">Request</th>
            <th scope="col">Status</th>
            <th scope="col">Due</th>
          </tr>
        </thead>
        <tbody>
          {requests.map((request) => (
            <tr key={request.id}>
              <td>
                <Link to={paths.documentRequest(request.id)}>{request.title}</Link>
                {request.uploadedFileName && (
                  <span className="d-block small text-secondary text-break">{request.uploadedFileName}</span>
                )}
              </td>
              <td>
                <StatusBadge status={request.status} />
              </td>
              <td className="small">
                {request.dueDate ? formatDate(request.dueDate) : <span className="text-secondary">None</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DocumentsTable({ documents }: { documents: StudentDocumentDto[] }) {
  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0">
        <caption className="visually-hidden">Documents</caption>
        <thead>
          <tr>
            <th scope="col">File</th>
            <th scope="col">From</th>
            <th scope="col">Uploaded</th>
            <th scope="col">
              <span className="visually-hidden">Download</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {documents.map((document) => (
            <tr key={document.id}>
              <td>
                <span className="text-break">{document.fileName}</span>
                <span className="d-block small text-secondary">{humanize(document.category)}</span>
              </td>
              <td>{document.source}</td>
              <td className="small">
                <DateText value={document.uploadedAt} />
              </td>
              <td className="text-end">
                <DownloadButton document={document} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Downloads one file through the API (audited); a failure shows under the button. */
function DownloadButton({ document }: { document: StudentDocumentDto }) {
  const messageFor = useErrorMessage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
      <button
        type="button"
        className="btn btn-sm btn-outline-primary"
        disabled={busy}
        aria-busy={busy}
        aria-label={`Download ${document.fileName}`}
        onClick={() => void download()}
      >
        <i className="bi bi-download" aria-hidden="true" />
      </button>
      {error && (
        <span className="d-block small text-danger" role="alert">
          {error}
        </span>
      )}
    </>
  );
}

export function MessagesTab({ studentId }: { studentId: string }) {
  const threads = useStudentMessagesQuery(studentId);
  if (threads.isLoading) return <LoadingPlaceholder label="Loading the messages" lines={4} />;
  if (threads.error || !threads.data) return <ErrorState error={threads.error} onRetry={() => void threads.refetch()} />;
  return (
    <SectionCard title="Messages" description="Conversations with this student, latest activity first.">
      {threads.data.length === 0 ? (
        <EmptyState title="No messages" icon="bi-chat-left-text" />
      ) : (
        <ThreadsList threads={threads.data} />
      )}
    </SectionCard>
  );
}

function ThreadsList({ threads }: { threads: ConsoleThreadDto[] }) {
  return (
    <ul className="list-group list-group-flush">
      {threads.map((thread) => {
        const last = thread.messages.at(-1);
        return (
          <li key={thread.id} className="list-group-item px-0">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <Link className="fw-semibold" to={paths.message(thread.id)}>
                {thread.subject}
              </Link>
              <StatusBadge status={thread.status} />
              {thread.unreadCount > 0 && <span className="badge text-bg-primary">{thread.unreadCount} unread</span>}
              <span className="ms-auto small text-secondary">
                <DateText value={thread.lastMessageAt} />
              </span>
            </div>
            <p className="small text-secondary mb-0">
              With {thread.with} · {thread.messages.length} {thread.messages.length === 1 ? 'message' : 'messages'}
            </p>
            {last && (
              <p className="small mb-0 text-truncate">
                <span className="fw-semibold">{last.senderLabel}:</span> {last.body}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function CorrectionsTab({ studentId }: { studentId: string }) {
  const corrections = useStudentCorrectionsQuery(studentId);
  const [reviewing, setReviewing] = useState<CorrectionDto | null>(null);
  if (corrections.isLoading) return <LoadingPlaceholder label="Loading the corrections" lines={4} />;
  if (corrections.error || !corrections.data) {
    return <ErrorState error={corrections.error} onRetry={() => void corrections.refetch()} />;
  }
  return (
    <SectionCard title="Corrections" description="Changes the student asked for to the record DHE holds, newest first.">
      {corrections.data.length === 0 ? (
        <EmptyState title="No correction requests" icon="bi-pencil-square" />
      ) : (
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <caption className="visually-hidden">Correction requests</caption>
            <thead>
              <tr>
                <th scope="col">Field</th>
                <th scope="col">Requested</th>
                <th scope="col">Status</th>
                <th scope="col">Submitted</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {corrections.data.map((correction) => {
                const canResolve = correction.actions.some((action) => action.allowed);
                return (
                  <tr key={correction.id}>
                    <td>{correction.fieldLabel}</td>
                    <td className="text-break">{correction.requestedValue}</td>
                    <td>
                      <StatusBadge status={correction.status} />
                    </td>
                    <td className="small">
                      <DateText value={correction.submittedAt} />
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        aria-label={`${canResolve ? 'Review' : 'View'} ${correction.fieldLabel.toLowerCase()}`}
                        onClick={() => setReviewing(correction)}
                      >
                        {canResolve ? 'Review' : 'View'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {reviewing && <CorrectionOffcanvas correction={reviewing} onClose={() => setReviewing(null)} />}
    </SectionCard>
  );
}
