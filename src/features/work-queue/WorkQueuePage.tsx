import {
  DateText,
  PageHeader,
  PriorityBadge,
  StatCard,
  StatusBadge,
  type UserRef,
  type WorkItemRowDto,
  type WorkItemType,
} from '@mmf/shared';
import { useState } from 'react';
import { useLookupsQuery } from '@/api/adminApi';
import { WORK_ITEMS_GRID_RESOURCE, useWorkItemCountsQuery } from '@/api/workQueueApi';
import { useAppSelector } from '@/app/hooks';
import { paths } from '@/app/paths';
import { selectUser } from '@/auth/sessionSlice';
import { DataGrid, type GridColumn, type GridToolbarContext } from '@/components/grid';
import { AssignOffcanvas } from './AssignOffcanvas';
import { WORK_ITEM_TYPE_LABELS, WORK_QUEUE_DEFAULT, chipLinks, workItemTypeLabel, workQueueViews } from './workQueue';

const columns: GridColumn<WorkItemRowDto>[] = [
  {
    field: 'number',
    header: 'Item',
    value: (item) => item.number,
    render: (item) => <span className="font-monospace">{item.number}</span>,
    filter: 'text',
    width: 110,
  },
  {
    field: 'type',
    header: 'Type',
    value: (item) => item.type,
    valueLabel: workItemTypeLabel,
    render: (item) => WORK_ITEM_TYPE_LABELS[item.type],
    filter: 'values',
    groupable: true,
  },
  {
    field: 'priority',
    header: 'Priority',
    value: (item) => item.priority,
    render: (item) => <PriorityBadge priority={item.priority} />,
    filter: 'values',
    groupable: true,
  },
  {
    field: 'student.lastName',
    header: 'Student',
    value: (item) => item.student?.displayName ?? null,
    render: (item) =>
      item.student ? (
        <>
          {item.student.lastName}, {item.student.firstName}
          <span className="d-block small text-secondary">SASID ending {item.student.sasidLast4}</span>
        </>
      ) : (
        <span className="text-secondary">No record yet</span>
      ),
    filter: 'text',
    exportFields: ['student.lastName', 'student.sasidLast4'],
    width: 200,
  },
  { field: 'summary', header: 'Summary', value: (item) => item.summary, filter: 'text', width: 320 },
  {
    field: 'status',
    header: 'Status',
    value: (item) => item.status,
    render: (item) => <StatusBadge status={item.status} />,
    filter: 'values',
    groupable: true,
  },
  {
    field: 'assignedTo.displayName',
    header: 'Assigned to',
    value: (item) => item.assignedTo?.displayName ?? null,
    render: (item) => item.assignedTo?.displayName ?? <span className="text-secondary">Unassigned</span>,
    filter: 'values',
    groupable: true,
  },
  {
    field: 'dueDate',
    header: 'Due',
    value: (item) => item.dueDate,
    render: (item) => (
      <>
        <DateText value={item.dueDate} format="date" />
        {item.isOverdue && (
          <span className="d-block">
            <StatusBadge status="Overdue" />
          </span>
        )}
      </>
    ),
    filter: 'date',
    exportFields: ['dueDate', 'isOverdue'],
  },
  {
    field: 'createdAt',
    header: 'Opened',
    value: (item) => item.createdAt,
    render: (item) => <DateText value={item.createdAt} format="date" />,
    filter: 'date',
  },
];

const rowKey = (item: WorkItemRowDto) => item.id;
const rowHref = (item: WorkItemRowDto) => paths.workItem(item.id);

/** Types with a card on the page: the ones B6 creates items for. */
const CARD_TYPES: WorkItemType[] = ['LockedAccount', 'UnmatchedStudent', 'OfferFileError'];

/** `/work-queue` Work Queue (DHE_CONSOLE_PLAN.md section 11, C3): the items staff follow up, soonest due first. */
export function WorkQueuePage() {
  const user = useAppSelector(selectUser);
  const counts = useWorkItemCountsQuery();
  const lookups = useLookupsQuery();
  const [assigning, setAssigning] = useState<{ items: WorkItemRowDto[]; done: () => void } | null>(null);
  const views = workQueueViews(user?.userId ?? null);
  const assignable: UserRef[] = lookups.data?.assignableUsers ?? [];

  const toolbar = ({ selected, clearSelection }: GridToolbarContext<WorkItemRowDto>) => (
    <button
      type="button"
      className="btn btn-outline-primary"
      disabled={selected.length === 0 || assignable.length === 0}
      onClick={() => setAssigning({ items: selected, done: clearSelection })}
    >
      <i className="bi bi-person-check me-1" aria-hidden="true" />
      Assign{selected.length > 0 ? ` ${String(selected.length)}` : ''}
    </button>
  );

  return (
    <>
      <PageHeader
        title="Work Queue"
        subtitle="Locked accounts, students who could not find their record, and offer file rows that need fixing."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Work Queue' }]}
      />
      <div className="row g-4 mb-4" aria-busy={counts.isLoading}>
        <div className="col-6 col-lg">
          <StatCard label="Open" value={counts.data?.allOpen ?? '…'} to={chipLinks.open()} />
        </div>
        {user && (
          <div className="col-6 col-lg">
            <StatCard label="Assigned to me" value={counts.data?.assignedToMe ?? '…'} to={chipLinks.mine(user.userId)} />
          </div>
        )}
        <div className="col-6 col-lg">
          <StatCard label="Overdue" value={counts.data?.overdue ?? '…'} to={chipLinks.overdue()} />
        </div>
        {CARD_TYPES.map((type) => (
          <div key={type} className="col-6 col-lg">
            <StatCard
              label={WORK_ITEM_TYPE_LABELS[type]}
              value={counts.data ? (counts.data.byType[type] ?? 0) : '…'}
              to={chipLinks.type(type)}
            />
          </div>
        ))}
      </div>
      <DataGrid
        resource={WORK_ITEMS_GRID_RESOURCE}
        label="Work items"
        columns={columns}
        rowKey={rowKey}
        rowHref={rowHref}
        views={views}
        defaultState={WORK_QUEUE_DEFAULT}
        selectable
        toolbar={toolbar}
        searchPlaceholder="Item number, student or summary"
        emptyTitle="No work items match"
      />
      {assigning && (
        <AssignOffcanvas
          items={assigning.items}
          users={assignable}
          currentUserId={user?.userId ?? null}
          onDone={() => {
            assigning.done();
            setAssigning(null);
          }}
          onClose={() => setAssigning(null)}
        />
      )}
    </>
  );
}
