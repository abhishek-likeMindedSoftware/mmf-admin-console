import { DateText, EditOffcanvas, ErrorState, LoadingPlaceholder, type OutboxItemDto, PageHeader } from '@mmf/shared';
import { useMemo, useState } from 'react';
import { OUTBOX_GRID_RESOURCE, useOutboxItemQuery } from '@/api/demoApi';
import { paths } from '@/app/paths';
import { DataGrid, type GridColumn, type GridView } from '@/components/grid';

const CHANNEL_LABELS: Record<string, string> = { Email: 'Email', Sms: 'Text message' };

const views: GridView[] = [
  { key: 'all', label: 'All', state: {} },
  { key: 'email', label: 'Email', state: { filters: [{ field: 'channel', op: 'in', values: ['Email'] }] } },
  { key: 'sms', label: 'Text messages', state: { filters: [{ field: 'channel', op: 'in', values: ['Sms'] }] } },
];

const rowKey = (row: OutboxItemDto) => row.id;

/**
 * `/demo/outbox` Outbox (DHE_CONSOLE_PLAN.md section 11, C9; Development and Demo only): every email the app sent, kept so the
 * demo can show it without reaching real people. Single-use links are stored with the token hidden.
 */
export function OutboxPage() {
  const [openId, setOpenId] = useState<string | null>(null);

  const columns = useMemo<GridColumn<OutboxItemDto>[]>(
    () => [
      {
        field: 'sentAt',
        header: 'Sent',
        value: (row) => row.sentAt,
        render: (row) => <DateText value={row.sentAt} />,
        filter: 'date',
        width: 180,
      },
      {
        field: 'subject',
        header: 'Message',
        value: (row) => row.subject,
        render: (row) => (
          <>
            <button type="button" className="btn btn-link p-0 text-start fw-semibold" onClick={() => setOpenId(row.id)}>
              {row.subject ?? CHANNEL_LABELS[row.channel]}
            </button>
            <span className="d-block small text-secondary">{row.bodyPreview}</span>
          </>
        ),
        filter: 'text',
        width: 420,
      },
      { field: 'to', header: 'To', value: (row) => row.to, filter: 'text' },
      {
        field: 'student.lastName',
        header: 'Student',
        value: (row) => row.student?.displayName ?? null,
        filter: 'text',
      },
      {
        field: 'templateCode',
        header: 'Template',
        value: (row) => row.templateCode,
        render: (row) => (row.templateCode ? <code>{row.templateCode}</code> : ''),
        valueLabel: (value) => value,
        filter: 'values',
        groupable: true,
      },
      {
        field: 'channel',
        header: 'Channel',
        value: (row) => row.channel,
        valueLabel: (value) => CHANNEL_LABELS[value] ?? value,
        render: (row) => CHANNEL_LABELS[row.channel] ?? row.channel,
        filter: 'values',
        groupable: true,
      },
    ],
    [],
  );

  return (
    <>
      <PageHeader
        title="Outbox"
        subtitle="Every email the app sent in this demo environment. Nothing here reached a real person."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Outbox' }]}
      />
      <DataGrid
        resource={OUTBOX_GRID_RESOURCE}
        label="Outbox"
        columns={columns}
        rowKey={rowKey}
        views={views}
        searchPlaceholder="Address, subject, template or student"
        emptyTitle="No messages yet"
      />
      {openId && <OutboxMessage id={openId} onClose={() => setOpenId(null)} />}
    </>
  );
}

function OutboxMessage({ id, onClose }: { id: string; onClose: () => void }) {
  const message = useOutboxItemQuery(id);
  const item = message.data;
  return (
    <EditOffcanvas
      open
      title={item?.subject ?? 'Message'}
      onClose={onClose}
      width={720}
      footer={
        <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
          Close
        </button>
      }
    >
      {message.isLoading ? (
        <LoadingPlaceholder label="Loading the message" lines={6} />
      ) : message.error || !item ? (
        <ErrorState error={message.error} onRetry={() => void message.refetch()} />
      ) : (
        <>
          <dl className="row small mb-3">
            <dt className="col-sm-3 text-secondary">To</dt>
            <dd className="col-sm-9 text-break">{item.to}</dd>
            <dt className="col-sm-3 text-secondary">Sent</dt>
            <dd className="col-sm-9">
              <DateText value={item.sentAt} />
            </dd>
            {item.student && (
              <>
                <dt className="col-sm-3 text-secondary">Student</dt>
                <dd className="col-sm-9">{item.student.displayName}</dd>
              </>
            )}
            {item.templateCode && (
              <>
                <dt className="col-sm-3 text-secondary">Template</dt>
                <dd className="col-sm-9">
                  <code>{item.templateCode}</code>
                </dd>
              </>
            )}
          </dl>
          {item.html ? (
            // The stored email as it was sent; sandboxed with no scripts, forms or navigation.
            <iframe title={`Email: ${item.subject ?? ''}`} srcDoc={item.html} sandbox="" className="w-100 border rounded" style={{ height: 480 }} />
          ) : (
            <p className="border rounded p-3 mb-0">{item.bodyPreview}</p>
          )}
        </>
      )}
    </EditOffcanvas>
  );
}
