import { CopyButton } from '@/components/CopyButton';
import {
  type ConsoleDocumentRequestDto,
  type ConsoleThreadDto,
  type CorrectionDto,
  DateText,
  EditOffcanvas,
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
  useStudentNotificationLogEntryQuery,
  useStudentNotificationLogQuery,
  useStudentTasksDocumentsQuery,
} from '@/api/studentsApi';
import { paths } from '@/app/paths';
import { EmailBodyFrame } from '@/components/EmailBodyFrame';
import { Pager } from '@/components/Pager';
import { CorrectionOffcanvas } from '@/features/corrections/CorrectionOffcanvas';
import { pageCount } from './student360';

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

/** The provider name the API logs when emails are written to a folder instead of being sent (Email:Provider = Pickup). */
const PICKUP_PROVIDER = 'Pickup';

/** Every email the app tried to send about this student, with whether the provider accepted it. */
export function NotificationLogTab({ studentId }: { studentId: string }) {
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const log = useStudentNotificationLogQuery({ id: studentId, page });
  const pages = log.data ? pageCount(log.data.totalCount, log.data.pageSize) : 1;
  return (
    <SectionCard
      title="Notification Log"
      description="Emails sent about this student, such as link invitations and claim confirmations. Newest first."
    >
      {log.isLoading ? (
        <LoadingPlaceholder label="Loading the notification log" lines={4} />
      ) : log.error || !log.data ? (
        <ErrorState error={log.error} onRetry={() => void log.refetch()} />
      ) : log.data.items.length === 0 ? (
        <EmptyState title="No emails sent yet" icon="bi-envelope" />
      ) : (
        <>
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <caption className="visually-hidden">Notification log</caption>
              <thead>
                <tr>
                  <th scope="col">Sent</th>
                  <th scope="col">Email</th>
                  <th scope="col">To</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {log.data.items.map((entry) => (
                  <tr key={entry.id}>
                    <td className="small text-nowrap">
                      <DateText value={entry.sentAt} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-link p-0 text-start fw-semibold"
                        aria-haspopup="dialog"
                        onClick={() => setOpenId(entry.id)}
                      >
                        {entry.subject}
                      </button>
                      {entry.templateCode && (
                        <span className="d-block small text-secondary">{humanize(entry.templateCode)}</span>
                      )}
                    </td>
                    <td className="text-break">
                      {entry.to}
                      {entry.recipientName && <span className="d-block small text-secondary">{entry.recipientName}</span>}
                    </td>
                    <td>
                      <StatusBadge status={entry.status} />
                      {entry.errorMessage && <span className="d-block small text-danger text-break">{entry.errorMessage}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager label="Notification log pages" page={page} pages={pages} busy={log.isFetching} onPage={setPage} />
        </>
      )}
      {openId && <NotificationLogDetail studentId={studentId} logId={openId} onClose={() => setOpenId(null)} />}
    </SectionCard>
  );
}

/** One logged email in a side panel: who it went to, whether it was accepted, and the message as sent. */
function NotificationLogDetail({ studentId, logId, onClose }: { studentId: string; logId: string; onClose: () => void }) {
  const entry = useStudentNotificationLogEntryQuery({ id: studentId, logId });
  const item = entry.data;
  return (
    <EditOffcanvas
      open
      title={item?.subject ?? 'Email'}
      onClose={onClose}
      width={720}
      footer={
        <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
          Close
        </button>
      }
    >
      {entry.isLoading ? (
        <LoadingPlaceholder label="Loading the email" lines={6} />
      ) : entry.error || !item ? (
        <ErrorState error={entry.error} onRetry={() => void entry.refetch()} />
      ) : (
        <>
          {item.status === 'Sent' && item.provider === PICKUP_PROVIDER ? (
            <div className="alert alert-warning d-flex align-items-center gap-2" role="status">
              <i className="bi bi-folder2-open" aria-hidden="true" />
              <span>
                <strong>Saved, not delivered.</strong> This environment writes emails to a pickup folder on the API server and
                does not send them to {item.to}.
              </span>
            </div>
          ) : item.status === 'Sent' ? (
            <div className="alert alert-success d-flex align-items-center gap-2" role="status">
              <i className="bi bi-check-circle-fill" aria-hidden="true" />
              <span>
                <strong>Sent.</strong> The email service accepted this email. It does not confirm the inbox received it.
              </span>
            </div>
          ) : (
            <div className="alert alert-danger" role="alert">
              <i className="bi bi-x-octagon-fill me-2" aria-hidden="true" />
              <strong>Failed.</strong> The email was not sent.
              {item.errorMessage && <span className="d-block small text-break mt-1">{item.errorMessage}</span>}
            </div>
          )}
          <dl className="row small mb-3">
            <dt className="col-sm-3 text-secondary">Sent</dt>
            <dd className="col-sm-9">
              <DateText value={item.sentAt} />
            </dd>
            <dt className="col-sm-3 text-secondary">To</dt>
            <dd className="col-sm-9 text-break">
              {item.recipientName ? `${item.recipientName} <${item.to}>` : item.to}
            </dd>
            {item.templateCode && (
              <>
                <dt className="col-sm-3 text-secondary">Template</dt>
                <dd className="col-sm-9">
                  <code>{item.templateCode}</code>
                </dd>
              </>
            )}
            <dt className="col-sm-3 text-secondary">Sent through</dt>
            <dd className="col-sm-9">{item.provider}</dd>
            {item.providerMessageId && (
              <>
                <dt className="col-sm-3 text-secondary">Provider message ID</dt>
                <dd className="col-sm-9 text-break">{item.providerMessageId}</dd>
              </>
            )}
            {item.linkUrl && (
              <>
                <dt className="col-sm-3 text-secondary">Link in the email</dt>
                <dd className="col-sm-9 text-break d-flex align-items-start gap-2">
                  <span className="flex-grow-1">{item.linkUrl}</span>
                  <CopyButton value={item.linkUrl} label="Copy the link in the email" />
                </dd>
              </>
            )}
          </dl>
          <h3 className="h6">Message</h3>
          <EmailBodyFrame title={`Email: ${item.subject}`} html={item.bodyHtml} />
          <p className="small text-secondary mt-2 mb-0">
            Single-use links are hidden in this saved copy, because the system keeps only a hash of each link and cannot show it
            again.
            {item.provider === PICKUP_PROVIDER && ' The working link is in this email\'s .eml file in the API\'s pickup folder.'}
          </p>
        </>
      )}
    </EditOffcanvas>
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
