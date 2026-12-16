import { type CorrectionDto, DateText, PageHeader, StatusBadge } from '@mmf/shared';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { CORRECTIONS_GRID_RESOURCE } from '@/api/correctionsApi';
import { paths } from '@/app/paths';
import { DataGrid, type GridColumn } from '@/components/grid';
import { CorrectionOffcanvas } from './CorrectionOffcanvas';
import { CORRECTIONS_DEFAULT, correctionFieldLabel, correctionViews } from './corrections';

const rowKey = (row: CorrectionDto) => row.id;

const longText = (text: string) => (
  <span className="d-inline-block text-truncate" style={{ maxWidth: '16rem' }} title={text}>
    {text}
  </span>
);

const buildColumns = (onReview: (row: CorrectionDto) => void): GridColumn<CorrectionDto>[] => [
  {
    field: 'student.lastName',
    header: 'Student',
    value: (row) => row.student.displayName,
    render: (row) => <Link to={paths.student(row.student.studentId, 'corrections')}>{row.student.displayName}</Link>,
    filter: 'text',
    exportFields: ['student.lastName', 'student.firstName'],
    width: 200,
  },
  { field: 'student.sasidLast4', header: 'SASID last 4', value: (row) => row.student.sasidLast4, filter: 'text' },
  {
    field: 'fieldName',
    header: 'Field',
    value: (row) => row.fieldName,
    valueLabel: correctionFieldLabel,
    render: (row) => row.fieldLabel,
    filter: 'values',
    groupable: true,
  },
  {
    field: 'currentValue',
    header: 'Current',
    value: (row) => row.currentValue,
    render: (row) => longText(row.currentValue),
    filter: 'text',
  },
  {
    field: 'requestedValue',
    header: 'Requested',
    value: (row) => row.requestedValue,
    render: (row) => longText(row.requestedValue),
    filter: 'text',
  },
  { field: 'reason', header: 'Reason', value: (row) => row.reason, render: (row) => longText(row.reason), filter: 'text' },
  {
    field: 'hasDocument',
    header: 'Document',
    value: (row) => (row.supportingDocument ? 'true' : 'false'),
    valueLabel: (value) => (value === 'true' ? 'Attached' : 'None'),
    render: (row) =>
      row.supportingDocument ? (
        <span>
          <i className="bi bi-paperclip" aria-hidden="true" /> Attached
        </span>
      ) : (
        <span className="text-secondary">None</span>
      ),
    filter: 'values',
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
    field: 'submittedAt',
    header: 'Submitted',
    value: (row) => row.submittedAt,
    render: (row) => <DateText value={row.submittedAt} />,
    filter: 'date',
  },
  {
    field: 'actions',
    header: 'Actions',
    sortable: false,
    exportFields: [],
    align: 'end',
    render: (row) => (
      <button
        type="button"
        className="btn btn-outline-primary btn-sm"
        aria-label={`Review ${row.fieldLabel.toLowerCase()} for ${row.student.displayName}`}
        onClick={() => onReview(row)}
      >
        Review
      </button>
    ),
  },
];

/**
 * `/corrections` Profile Corrections (DHE_CONSOLE_PLAN.md section 11): the changes students asked for to their DESE
 * record. Staff review each one and approve or reject it with a resolution note.
 */
export function CorrectionsPage() {
  const [reviewing, setReviewing] = useState<CorrectionDto | null>(null);
  const columns = useMemo(() => buildColumns(setReviewing), []);

  return (
    <>
      <PageHeader
        title="Profile Corrections"
        subtitle="Changes students asked for to the record DHE holds. Approve to update the record, or reject with a note."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Profile Corrections' }]}
      />
      <DataGrid
        resource={CORRECTIONS_GRID_RESOURCE}
        label="Profile corrections"
        columns={columns}
        rowKey={rowKey}
        defaultState={CORRECTIONS_DEFAULT}
        views={correctionViews}
        searchPlaceholder="Student, SASID or requested value"
        emptyTitle="No correction requests"
      />
      {reviewing && <CorrectionOffcanvas correction={reviewing} onClose={() => setReviewing(null)} />}
    </>
  );
}
