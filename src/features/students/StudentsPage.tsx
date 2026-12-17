import { DateText, PageHeader, type StudentRowDto, StatusBadge, useErrorMessage } from '@mmf/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { MAX_INVITATIONS, useSendInvitationsMutation } from '@/api/invitationsApi';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { DataGrid, type GridColumn, type GridToolbarContext, type GridView } from '@/components/grid';
import { AddStudentOffcanvas } from './AddStudentOffcanvas';
import { ImportContactsOffcanvas } from './ImportContactsOffcanvas';
import { ImportStudentsOffcanvas } from './ImportStudentsOffcanvas';
import { SkippedList } from '@/components/SkippedList';

const columns: GridColumn<StudentRowDto>[] = [
  {
    field: 'lastName',
    header: 'Student',
    value: (row) => `${row.lastName}, ${row.firstName}`,
    render: (row) => (
      <>
        {row.lastName}, {row.firstName}
        {row.preferredName && (
          <span className="d-block small text-secondary fw-normal">Goes by {row.preferredName}</span>
        )}
      </>
    ),
    filter: 'text',
    exportFields: ['lastName', 'firstName', 'preferredName'],
    width: 200,
  },
  { field: 'sasidLast4', header: 'SASID last 4', value: (row) => row.sasidLast4, filter: 'text' },
  {
    field: 'email',
    header: 'Email',
    value: (row) => row.email ?? null,
    render: (row) => row.email ?? <span className="text-secondary">None</span>,
    filter: 'text',
    width: 220,
  },
  { field: 'mobilePhone', header: 'Phone', value: (row) => row.mobilePhone ?? null, filter: 'text' },
  {
    field: 'district',
    header: 'School',
    value: (row) => row.district,
    valueLabel: (value) => value,
    render: (row) => (
      <>
        {row.highSchool}
        <span className="d-block small text-secondary">{row.district}</span>
      </>
    ),
    filter: 'values',
    groupable: true,
    exportFields: ['highSchool', 'district'],
    width: 220,
  },
  { field: 'classYear', header: 'Class year', value: (row) => row.classYear, filter: 'number', groupable: true },
  {
    field: 'linkStatus',
    header: 'Link status',
    value: (row) => row.linkStatus,
    render: (row) => <StatusBadge status={row.linkStatus} />,
    filter: 'values',
    groupable: true,
  },
  { field: 'offerCount', header: 'Offers', value: (row) => row.offerCount, filter: 'number', align: 'end' },
  {
    field: 'claim.status',
    header: 'Claim',
    value: (row) => row.claim?.status ?? null,
    render: (row) =>
      row.claim ? (
        <>
          <StatusBadge status={row.claim.status} />
          <span className="d-block small text-secondary font-monospace">{row.claim.claimNumber}</span>
        </>
      ) : (
        <span className="text-secondary">No claim</span>
      ),
    filter: 'values',
    groupable: true,
    exportFields: ['claim.status', 'claim.claimNumber'],
  },
  {
    field: 'lastActivityAt',
    header: 'Last activity',
    value: (row) => row.lastActivityAt,
    render: (row) =>
      row.lastActivityAt ? <DateText value={row.lastActivityAt} /> : <span className="text-secondary">None</span>,
    filter: 'date',
  },
];

const views: GridView[] = [
  { key: 'all', label: 'All students', state: {} },
  {
    key: 'not-linked',
    label: 'Not linked',
    state: { filters: [{ field: 'linkStatus', op: 'in', values: ['NotLinked'] }] },
  },
  { key: 'locked', label: 'Locked', state: { filters: [{ field: 'linkStatus', op: 'in', values: ['Locked'] }] } },
  {
    key: 'linked-no-claim',
    label: 'Linked with no claim',
    state: {
      filters: [
        { field: 'linkStatus', op: 'in', values: ['LinkedByVerification', 'LinkedByDhe'] },
        { field: 'claim.status', op: 'isnull', values: [] },
      ],
    },
  },
  { key: 'claimed', label: 'Claimed', state: { filters: [{ field: 'claim.status', op: 'notnull', values: [] }] } },
];

const rowKey = (row: StudentRowDto) => row.id;
const rowHref = (row: StudentRowDto) => paths.student(row.id);

/**
 * `/students` Students & Profiles (plan section 11, C4): every pre-admitted student, searched, filtered and exported on
 * the server. Institution users see only the students who claimed a spot at their college (the API scopes the rows).
 */
export function StudentsPage() {
  const can = useCan();
  const navigate = useNavigate();
  const messageFor = useErrorMessage();
  const [send, sending] = useSendInvitationsMutation();
  const [importing, setImporting] = useState<{ kind: 'contacts' | 'students'; refresh: () => void } | null>(null);
  const [adding, setAdding] = useState(false);
  const canInvite = can('students.editContact');
  const canAdd = can('students.manage');

  const toolbar = ({ selected, clearSelection, refresh }: GridToolbarContext<StudentRowDto>) => (
    <>
      {canAdd && (
        <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
          <i className="bi bi-plus-lg me-1" aria-hidden="true" />
          Add Student
        </button>
      )}
      {canInvite && (
        <>
          <button type="button" className="btn btn-outline-primary" onClick={() => setImporting({ kind: 'students', refresh })}>
            <i className="bi bi-upload me-1" aria-hidden="true" />
            Import Students
          </button>
          <button type="button" className="btn btn-outline-primary" onClick={() => setImporting({ kind: 'contacts', refresh })}>
            <i className="bi bi-upload me-1" aria-hidden="true" />
            Import Contacts
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={selected.length === 0 || selected.length > MAX_INVITATIONS || sending.isLoading}
            title={selected.length > MAX_INVITATIONS ? `Choose at most ${String(MAX_INVITATIONS)} students.` : undefined}
            onClick={() => {
              void send(selected.map((row) => row.id)).then((response) => {
                if (!('error' in response)) clearSelection();
              });
            }}
          >
            <i className="bi bi-envelope me-1" aria-hidden="true" />
            Send Link Invitation{selected.length > 0 ? ` (${String(selected.length)})` : ''}
          </button>
        </>
      )}
    </>
  );

  return (
    <>
      <PageHeader
        title="Students & Profiles"
        subtitle="Pre-admitted students, how far they have got, and their claims."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Students & Profiles' }]}
      />
      <div aria-live="polite">
        {sending.data && (
          <div className="alert alert-info">
            {sending.data.sent} invitations sent, {sending.data.skipped.length} left out.
            <SkippedList items={sending.data.skipped} />
          </div>
        )}
        {sending.error && <div className="alert alert-danger">{messageFor(sending.error)}</div>}
      </div>
      <DataGrid
        resource="students"
        label="Students"
        columns={columns}
        rowKey={rowKey}
        rowHref={rowHref}
        views={views}
        selectable
        toolbar={canInvite || canAdd ? toolbar : undefined}
        searchPlaceholder="Name, SASID last 4 or claim number"
        emptyTitle="No students match"
      />
      {adding && (
        <AddStudentOffcanvas
          onCreated={(studentId) => {
            setAdding(false);
            void navigate(paths.student(studentId));
          }}
          onClose={() => setAdding(false)}
        />
      )}
      {importing?.kind === 'contacts' && <ImportContactsOffcanvas onImported={importing.refresh} onClose={() => setImporting(null)} />}
      {importing?.kind === 'students' && <ImportStudentsOffcanvas onImported={importing.refresh} onClose={() => setImporting(null)} />}
    </>
  );
}
