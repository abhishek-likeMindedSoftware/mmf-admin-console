import { type ConsoleDocumentRequestDto, DateText, PageHeader, StatusBadge, formatNumber } from '@mmf/shared';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { DOCUMENT_REQUESTS_GRID_RESOURCE } from '@/api/documentRequestsApi';
import { useAppSelector } from '@/app/hooks';
import { paths } from '@/app/paths';
import { selectUser } from '@/auth/sessionSlice';
import { useCan } from '@/auth/useCan';
import { DataGrid, type GridColumn, type GridView } from '@/components/grid';
import { NewDocumentRequestOffcanvas } from './NewDocumentRequestOffcanvas';

const studentColumn = (college: boolean): GridColumn<ConsoleDocumentRequestDto> => ({
  field: 'student.lastName',
  header: 'Student',
  value: (row) => row.studentName,
  render: (row) => (
    <>
      <span className="d-block fw-semibold">{row.studentName}</span>
      {!college && <span className="d-block small text-secondary">SASID ending {row.sasidLast4}</span>}
    </>
  ),
  filter: 'text',
  exportFields: college ? ['student.lastName', 'student.firstName'] : ['student.lastName', 'student.firstName', 'student.sasidLast4'],
  width: 220,
});

const requestedByColumn: GridColumn<ConsoleDocumentRequestDto> = {
  field: 'requestedBy',
  header: 'Requested by',
  value: (row) => row.requestedBy,
  valueLabel: (value) => value,
  filter: 'values',
  groupable: true,
};

const trailingColumns: GridColumn<ConsoleDocumentRequestDto>[] = [
  {
    field: 'title',
    header: 'Document',
    value: (row) => row.title,
    render: (row) => (
      <>
        <span className="d-block">{row.title}</span>
        {row.returnReason && row.status === 'Returned' && (
          <span className="d-block small text-secondary">Sent back: {row.returnReason}</span>
        )}
      </>
    ),
    filter: 'text',
    width: 280,
  },
  {
    field: 'dueDate',
    header: 'Due',
    value: (row) => row.dueDate,
    render: (row) => <DateText value={row.dueDate} format="date" empty="No date" />,
    filter: 'date',
  },
  {
    field: 'status',
    header: 'Status',
    value: (row) => row.status,
    render: (row) => <StatusBadge status={row.status} />,
    filter: 'values',
    groupable: true,
  },
  {
    field: 'uploadCount',
    header: 'Uploads',
    value: (row) => row.uploadCount,
    render: (row) => (
      <>
        <span className="d-block tabular-nums">{formatNumber(row.uploadCount)}</span>
        {row.uploadedFileName && <span className="d-block small text-secondary text-break">{row.uploadedFileName}</span>}
      </>
    ),
    filter: 'number',
    align: 'end',
  },
  {
    field: 'requestedAt',
    header: 'Requested',
    value: (row) => row.requestedAt,
    render: (row) => <DateText value={row.requestedAt} format="date" />,
    filter: 'date',
  },
];

const views: GridView[] = [
  { key: 'waiting', label: 'Waiting for student', state: { filters: [{ field: 'status', op: 'in', values: ['Requested'] }] } },
  { key: 'to-review', label: 'To review', state: { filters: [{ field: 'status', op: 'in', values: ['Uploaded'] }] } },
  { key: 'returned', label: 'Returned', state: { filters: [{ field: 'status', op: 'in', values: ['Returned'] }] } },
  { key: 'accepted', label: 'Accepted', state: { filters: [{ field: 'status', op: 'in', values: ['Accepted'] }] } },
  { key: 'all', label: 'All', state: {} },
];

const rowKey = (row: ConsoleDocumentRequestDto) => row.id;
const rowHref = (row: ConsoleDocumentRequestDto) => paths.documentRequest(row.id);

/**
 * `/document-requests` Document Requests (DHE_CONSOLE_PLAN.md section 11, C7): ask a student for a document, then open each
 * request to accept or send back what they upload. DHE staff see every request; a college user sees only its own (the API
 * scopes the rows from the sign-in), without the SASID or the Requested by column.
 */
export function DocumentRequestsPage() {
  const can = useCan();
  const navigate = useNavigate();
  const user = useAppSelector(selectUser);
  const college = user?.institution ?? null;
  const [creating, setCreating] = useState(false);
  const columns = useMemo(
    () => [studentColumn(college !== null), ...(college ? [] : [requestedByColumn]), ...trailingColumns],
    [college],
  );

  const toolbar = can('documentRequests.manage')
    ? () => (
        <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
          <i className="bi bi-plus-lg me-1" aria-hidden="true" />
          New request
        </button>
      )
    : undefined;

  return (
    <>
      <PageHeader
        title="Document Requests"
        subtitle="Ask a student for a document. When they upload it, open the request and accept it, or send it back with a reason."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Document Requests' }]}
      />
      <DataGrid
        resource={DOCUMENT_REQUESTS_GRID_RESOURCE}
        label="Document requests"
        columns={columns}
        rowKey={rowKey}
        rowHref={rowHref}
        views={views}
        toolbar={toolbar}
        searchPlaceholder="Student, SASID or document"
        emptyTitle="No requests match"
      />
      {creating && (
        <NewDocumentRequestOffcanvas
          college={college?.shortName ?? null}
          onCreated={(created) => void navigate(paths.documentRequest(created.request.id))}
          onClose={() => setCreating(false)}
        />
      )}
    </>
  );
}
