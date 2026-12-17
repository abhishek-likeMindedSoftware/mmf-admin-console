import {
  type AcknowledgeResultDto,
  DateText,
  type DeliveryRowDto,
  FormAlert,
  PageHeader,
  StatusBadge,
  useErrorMessage,
} from '@mmf/shared';
import { useMemo, useState } from 'react';
import { DELIVERIES_GRID_RESOURCE, useAcknowledgeDeliveriesMutation } from '@/api/deliveriesApi';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { DataGrid, type GridColumn, type GridToolbarContext, type GridView } from '@/components/grid';
import { HOUSING_LABELS, channelLabel } from './deliveryLabels';

const claimColumn: GridColumn<DeliveryRowDto> = {
  field: 'claimNumber',
  header: 'Claim',
  value: (row) => row.claimNumber,
  render: (row) => (
    <>
      <span className="font-monospace">{row.claimNumber}</span>
      {row.action === 'withdraw' && <span className="small text-secondary"> (withdrawal)</span>}
    </>
  ),
  filter: 'text',
  exportFields: ['claimNumber', 'action'],
  width: 170,
};

const studentColumn: GridColumn<DeliveryRowDto> = {
  field: 'student.lastName',
  header: 'Student',
  value: (row) => row.student.displayName,
  filter: 'text',
};

const institutionColumn: GridColumn<DeliveryRowDto> = {
  field: 'institution',
  header: 'Institution',
  value: (row) => row.institution.shortName,
  valueLabel: (value) => value,
  filter: 'values',
  groupable: true,
};

const channelColumn: GridColumn<DeliveryRowDto> = {
  field: 'channelType',
  header: 'Channel',
  value: (row) => row.channelType,
  valueLabel: (value) => channelLabel(value),
  render: (row) => channelLabel(row.channelType),
  filter: 'values',
  groupable: true,
};

const programColumns: GridColumn<DeliveryRowDto>[] = [
  { field: 'program', header: 'Program', value: (row) => row.programName, filter: 'values', groupable: true },
  {
    field: 'housing',
    header: 'Housing',
    value: (row) => row.housingInterest,
    valueLabel: (value) => HOUSING_LABELS[value] ?? value,
    render: (row) => (row.housingInterest ? (HOUSING_LABELS[row.housingInterest] ?? row.housingInterest) : ''),
    filter: 'values',
    groupable: true,
  },
];

const statusColumn: GridColumn<DeliveryRowDto> = {
  field: 'status',
  header: 'Status',
  value: (row) => row.status,
  render: (row) => <StatusBadge status={row.status} />,
  filter: 'values',
  groupable: true,
};

const trailingColumns: GridColumn<DeliveryRowDto>[] = [
  {
    field: 'attemptCount',
    header: 'Attempts',
    value: (row) => row.attemptCount,
    render: (row) => <span className="tabular-nums">{row.attemptCount}</span>,
    filter: 'number',
    align: 'end',
  },
  {
    field: 'lastError',
    header: 'Last error',
    value: (row) => row.lastError,
    render: (row) => (row.lastError ? <span className="small text-danger">{row.lastError}</span> : ''),
    filter: 'text',
    sortable: false,
    width: 260,
  },
  {
    field: 'lastAttemptAt',
    header: 'Last attempt',
    value: (row) => row.lastAttemptAt,
    render: (row) => <DateText value={row.lastAttemptAt} empty="Not sent yet" />,
    filter: 'date',
  },
];

const acknowledgedColumn: GridColumn<DeliveryRowDto> = {
  field: 'acknowledgedAt',
  header: 'Acknowledged',
  value: (row) => row.acknowledgedAt,
  render: (row) => <DateText value={row.acknowledgedAt} format="date" empty="Waiting" />,
  filter: 'date',
  exportFields: ['acknowledgedAt', 'acknowledgedBy'],
};

const views: GridView[] = [
  {
    key: 'needs-acknowledgment',
    label: 'Needs acknowledgment',
    state: { filters: [{ field: 'status', op: 'in', values: ['Delivered'] }] },
  },
  { key: 'failed', label: 'Failed', state: { filters: [{ field: 'status', op: 'in', values: ['Failed'] }] } },
  { key: 'acknowledged', label: 'Acknowledged', state: { filters: [{ field: 'status', op: 'in', values: ['Acknowledged'] }] } },
  { key: 'all', label: 'All', state: {} },
];

const rowKey = (row: DeliveryRowDto) => row.id;
const rowHref = (row: DeliveryRowDto) => paths.delivery(row.id);

/**
 * `/deliveries` Deliveries (DHE_CONSOLE_PLAN.md section 11, C6): the records sent to each college. DHE staff see every
 * college; a college user sees only its own (the API scopes the rows from the sign-in), with Program and Housing in place
 * of the Institution column, and acknowledges records in bulk.
 */
export function DeliveriesPage() {
  const can = useCan();
  const college = can('deliveries.acknowledge');
  const messageFor = useErrorMessage();
  const [acknowledge, acknowledging] = useAcknowledgeDeliveriesMutation();
  const [result, setResult] = useState<AcknowledgeResultDto | null>(null);
  const columns = useMemo(
    () => [
      claimColumn,
      studentColumn,
      ...(college ? programColumns : [institutionColumn, channelColumn]),
      statusColumn,
      ...trailingColumns,
      acknowledgedColumn,
    ],
    [college],
  );

  const onAcknowledge = async (selected: DeliveryRowDto[], clearSelection: () => void) => {
    setResult(null);
    const response = await acknowledge(selected.map((row) => row.id));
    if ('data' in response && response.data) {
      setResult(response.data);
      clearSelection();
    }
  };

  const toolbar = college
    ? ({ selected, clearSelection }: GridToolbarContext<DeliveryRowDto>) => (
        <button
          type="button"
          className="btn btn-primary"
          disabled={selected.length === 0 || acknowledging.isLoading}
          aria-busy={acknowledging.isLoading}
          onClick={() => void onAcknowledge(selected, clearSelection)}
        >
          <i className="bi bi-check2-circle me-1" aria-hidden="true" />
          Acknowledge{selected.length > 0 ? ` ${String(selected.length)}` : ''}
        </button>
      )
    : undefined;

  return (
    <>
      <PageHeader
        title="Deliveries"
        subtitle={
          college
            ? 'Claims sent to your college. Acknowledge each one once your admissions system has it.'
            : 'Every claim and withdrawal sent to a college, and whether the college has acknowledged it.'
        }
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Deliveries' }]}
      />
      <FormAlert message={acknowledging.error ? messageFor(acknowledging.error) : undefined} />
      {result && <AcknowledgeResult result={result} onDismiss={() => setResult(null)} />}
      <DataGrid
        resource={DELIVERIES_GRID_RESOURCE}
        label="Deliveries"
        columns={columns}
        rowKey={rowKey}
        rowHref={rowHref}
        views={views}
        selectable={college}
        toolbar={toolbar}
        searchPlaceholder="Claim number, student or college"
        emptyTitle="No deliveries match"
      />
    </>
  );
}

function AcknowledgeResult({ result, onDismiss }: { result: AcknowledgeResultDto; onDismiss: () => void }) {
  const done = result.acknowledged === 1 ? '1 record acknowledged.' : `${String(result.acknowledged)} records acknowledged.`;
  return (
    <div
      className={`alert ${result.skipped.length > 0 ? 'alert-warning' : 'alert-success'} d-flex align-items-start gap-3`}
      role="status"
      aria-live="polite"
    >
      <div className="flex-grow-1">
        <p className="mb-0 fw-semibold">{done}</p>
        {result.skipped.length > 0 && (
          <>
            <p className="mb-1 mt-2">
              {result.skipped.length === 1 ? '1 record was skipped:' : `${String(result.skipped.length)} records were skipped:`}
            </p>
            <ul className="mb-0">
              {result.skipped.map((row) => (
                <li key={row.id}>
                  {row.claimNumber ? <span className="font-monospace">{row.claimNumber}</span> : 'A record'}: {row.reason}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <button type="button" className="btn-close" aria-label="Dismiss the result" onClick={onDismiss} />
    </div>
  );
}
