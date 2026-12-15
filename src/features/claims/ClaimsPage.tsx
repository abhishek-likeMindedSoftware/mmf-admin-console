import { type ClaimListRowDto, DateText, PageHeader, StatusBadge } from '@mmf/shared';
import { CLAIMS_GRID_RESOURCE } from '@/api/claimsApi';
import { paths } from '@/app/paths';
import { DataGrid, type GridColumn, type GridView } from '@/components/grid';

const HOUSING: Record<string, string> = { OnCampus: 'On campus', Commute: 'Commuting', Undecided: 'Not sure yet' };

const columns: GridColumn<ClaimListRowDto>[] = [
  {
    field: 'claimNumber',
    header: 'Claim',
    value: (row) => row.claimNumber,
    render: (row) => <span className="font-monospace">{row.claimNumber}</span>,
    filter: 'text',
    width: 160,
  },
  {
    field: 'studentLastName',
    header: 'Student',
    value: (row) => row.studentName,
    filter: 'text',
    exportFields: ['studentLastName', 'studentFirstName'],
    width: 200,
  },
  { field: 'sasidLast4', header: 'SASID last 4', value: (row) => row.sasidLast4, filter: 'text' },
  { field: 'highSchool', header: 'High school', value: (row) => row.highSchool, filter: 'values', groupable: true },
  {
    field: 'institution',
    header: 'College',
    value: (row) => row.institution,
    valueLabel: (value) => value,
    filter: 'values',
    groupable: true,
  },
  { field: 'program', header: 'Program', value: (row) => row.program, filter: 'values', groupable: true },
  {
    field: 'housing',
    header: 'Housing',
    value: (row) => row.housing,
    valueLabel: (value) => HOUSING[value] ?? value,
    render: (row) => (row.housing ? (HOUSING[row.housing] ?? row.housing) : ''),
    filter: 'values',
    groupable: true,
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
];

const views: GridView[] = [
  { key: 'all', label: 'All claims', state: {} },
  {
    key: 'waiting',
    label: 'Waiting for the college',
    state: { filters: [{ field: 'status', op: 'in', values: ['Submitted', 'Delivered'] }] },
  },
  { key: 'received', label: 'Received', state: { filters: [{ field: 'status', op: 'in', values: ['Acknowledged'] }] } },
  { key: 'withdrawn', label: 'Withdrawn', state: { filters: [{ field: 'status', op: 'in', values: ['Withdrawn'] }] } },
];

const rowKey = (row: ClaimListRowDto) => row.id;
const rowHref = (row: ClaimListRowDto) => paths.claim(row.claimNumber);

/**
 * `/claims` Claims: every claim a student has submitted. DHE sees all colleges; a college user sees only its own (the
 * API scopes the rows from the sign-in, never from the page).
 */
export function ClaimsPage() {
  return (
    <>
      <PageHeader
        title="Claims"
        subtitle="Students who claimed their spot, and whether the college has confirmed it."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Claims' }]}
      />
      <DataGrid
        resource={CLAIMS_GRID_RESOURCE}
        label="Claims"
        columns={columns}
        rowKey={rowKey}
        rowHref={rowHref}
        views={views}
        searchPlaceholder="Claim number, student, SASID or college"
        emptyTitle="No claims yet"
      />
    </>
  );
}
