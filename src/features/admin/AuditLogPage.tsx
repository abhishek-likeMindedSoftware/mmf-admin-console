import { type AuditEntryDto, DateText, PageHeader, humanize } from '@mmf/shared';
import { paths } from '@/app/paths';
import { AuditValue } from '@/components/AuditTable';
import { DataGrid, type GridColumn } from '@/components/grid';
import { AUDIT_GRID_RESOURCE, AUDIT_VIEWS, actionName } from './auditLog';

const rowKey = (entry: AuditEntryDto) => entry.id;

const empty = <span className="text-secondary">None</span>;

const columns: GridColumn<AuditEntryDto>[] = [
  {
    field: 'occurredAt',
    header: 'When',
    value: (entry) => entry.occurredAt,
    render: (entry) => <DateText value={entry.occurredAt} />,
    filter: 'date',
    width: 180,
  },
  {
    field: 'actorId',
    header: 'Who',
    value: (entry) => entry.actorId,
    filter: 'text',
    width: 220,
  },
  {
    field: 'actorType',
    header: 'Actor type',
    value: (entry) => entry.actorType,
    valueLabel: humanize,
    filter: 'values',
    groupable: true,
    width: 130,
  },
  {
    field: 'action',
    header: 'Action',
    value: (entry) => entry.action,
    render: (entry) => (
      <>
        <span className="d-block">{humanize(actionName(entry.action))}</span>
        <span className="d-block small text-secondary font-monospace">{entry.action}</span>
      </>
    ),
    filter: 'values',
    groupable: true,
    width: 220,
  },
  {
    field: 'entityName',
    header: 'Record',
    value: (entry) => entry.entityName,
    render: (entry) => (
      <>
        <span className="d-block">{humanize(entry.entityName)}</span>
        <span className="d-block small text-secondary font-monospace text-break">{entry.entityId}</span>
      </>
    ),
    valueLabel: humanize,
    filter: 'values',
    groupable: true,
    exportFields: ['entityName', 'entityId'],
    width: 240,
  },
  {
    field: 'fieldName',
    header: 'Field',
    value: (entry) => entry.fieldName,
    render: (entry) => (entry.fieldName ? humanize(entry.fieldName) : empty),
    filter: 'values',
    groupable: true,
    width: 160,
  },
  {
    field: 'oldValue',
    header: 'Old value',
    render: (entry) => <AuditValue value={entry.oldValue} />,
    filter: 'text',
    sortable: false,
    width: 200,
  },
  {
    field: 'newValue',
    header: 'New value',
    render: (entry) => <AuditValue value={entry.newValue} />,
    filter: 'text',
    sortable: false,
    width: 200,
  },
  {
    field: 'reason',
    header: 'Reason',
    render: (entry) => entry.reason ?? empty,
    filter: 'text',
    sortable: false,
    width: 260,
  },
  {
    field: 'correlationId',
    header: 'Request',
    render: (entry) => <span className="small font-monospace">{entry.correlationId}</span>,
    filter: 'text',
    sortable: false,
    width: 180,
  },
];

/**
 * `/admin/audit` Audit Log (DHE_CONSOLE_PLAN.md section 11, C9): every change, sign-in and staff action, newest first. Read-only;
 * birth dates and SASIDs are already masked in the rows. Program and Super Administrators and Read-only staff.
 */
export function AuditLogPage() {
  return (
    <>
      <PageHeader
        title="Audit Log"
        subtitle="Every change, sign-in and staff action, newest first. Rows are never changed or removed."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Audit Log' }]}
      />
      <DataGrid
        resource={AUDIT_GRID_RESOURCE}
        label="Audit log"
        columns={columns}
        rowKey={rowKey}
        views={AUDIT_VIEWS}
        searchPlaceholder="Who, action, record, field or request id"
        emptyTitle="No audit rows match"
      />
    </>
  );
}
