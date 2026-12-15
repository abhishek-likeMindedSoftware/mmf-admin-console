import { DateText, PageHeader, type StudentRowDto, StatusBadge } from '@mmf/shared';
import { paths } from '@/app/paths';
import { DataGrid, type GridColumn, type GridView } from '@/components/grid';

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
const rowHref = (row: StudentRowDto) => `${paths.students}/${row.id}`;

/**
 * `/students` Students & Profiles (plan section 11, C4): every pre-admitted student, searched, filtered and exported on
 * the server. Institution users see only the students who claimed a spot at their college (the API scopes the rows).
 */
export function StudentsPage() {
  return (
    <>
      <PageHeader
        title="Students & Profiles"
        subtitle="Pre-admitted students, how far they have got, and their claims."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Students & Profiles' }]}
      />
      <DataGrid
        resource="students"
        label="Students"
        columns={columns}
        rowKey={rowKey}
        rowHref={rowHref}
        views={views}
        selectable
        searchPlaceholder="Name, SASID last 4 or claim number"
        emptyTitle="No students match"
      />
    </>
  );
}
