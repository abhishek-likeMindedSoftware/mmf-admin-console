import {
  type ConsoleOfferRowDto,
  DateText,
  EditOffcanvas,
  ErrorState,
  FormAlert,
  LoadingPlaceholder,
  MoneyText,
  type OfferFileDetailDto,
  type OfferFileRecordDto,
  PageHeader,
  SectionCard,
  StatCard,
  StatusBadge,
  formatNumber,
  useErrorMessage,
} from '@mmf/shared';
import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import {
  offerFileOffersResource,
  offerFileRecordsResource,
  useOfferFileHistoryQuery,
  useOfferFilePublishPreviewQuery,
  useOfferFileQuery,
  usePublishOfferFileMutation,
  useReprocessOfferFileMutation,
  useValidateOfferFileMutation,
} from '@/api/offerFilesApi';
import { type OfferFileTab, paths } from '@/app/paths';
import { AuditTable } from '@/components/AuditTable';
import { DataGrid, type GridColumn, type GridState } from '@/components/grid';
import { FixRecordOffcanvas } from './FixRecordOffcanvas';

const tabs: { value: OfferFileTab; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'rows', label: 'Rows' },
  { value: 'errors', label: 'Errors' },
  { value: 'offers', label: 'Offers' },
  { value: 'history', label: 'History' },
];

const isTab = (value: string | undefined): value is OfferFileTab => tabs.some((tab) => tab.value === value);

const FIXABLE = new Set(['Error', 'Duplicate', 'Fixed']);

/** The Errors tab: the Rows grid opened on the rows that still need fixing. */
const ERRORS_DEFAULT: Partial<GridState> = { filters: [{ field: 'status', op: 'in', values: ['Error', 'Duplicate'] }] };

const action = (file: OfferFileDetailDto, name: string) => file.actions.find((item) => item.action === name);

/** `/offer-files/:id/:tab?` One offer file (DHE_CONSOLE_PLAN.md section 11, C5): its rows, errors, offers and history. */
export function OfferFilePage() {
  const { id = '', tab } = useParams();
  const file = useOfferFileQuery(id);

  if (tab !== undefined && !isTab(tab)) return <Navigate to={paths.offerFile(id)} replace />;
  if (file.isLoading) return <LoadingPlaceholder label="Loading the offer file" lines={8} />;
  if (file.error || !file.data) return <ErrorState error={file.error} onRetry={() => void file.refetch()} />;
  return <OfferFile file={file.data} tab={tab ?? 'overview'} />;
}

function OfferFile({ file, tab }: { file: OfferFileDetailDto; tab: OfferFileTab }) {
  const messageFor = useErrorMessage();
  const [validate, validated] = useValidateOfferFileMutation();
  const [reprocess, reprocessed] = useReprocessOfferFileMutation();
  const [publishing, setPublishing] = useState(false);
  const [fixing, setFixing] = useState<OfferFileRecordDto | null>(null);
  const canFix = file.status === 'Validated';
  const recordColumns = useMemo(() => recordGridColumns(canFix ? setFixing : null), [canFix]);
  const actionError = validated.error ?? reprocessed.error;
  const busy = validated.isLoading || reprocessed.isLoading;

  const button = (name: string, label: string, onClick: () => void, primary = false) => {
    const state = action(file, name);
    if (!state) return null;
    return (
      <button
        type="button"
        className={`btn ${primary ? 'btn-primary' : 'btn-outline-primary'}`}
        disabled={!state.allowed || busy}
        title={state.allowed ? undefined : (state.reason ?? undefined)}
        onClick={onClick}
      >
        {label}
      </button>
    );
  };

  return (
    <>
      <PageHeader
        title={`${file.term.name} offer file, version ${String(file.version)}`}
        subtitle={
          <span className="d-flex flex-wrap align-items-center gap-2">
            <span className="font-monospace">{file.fileName}</span>
            <StatusBadge status={file.status} />
            {file.isCurrent && <span className="badge text-bg-light border">Current</span>}
          </span>
        }
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Offer Files', to: paths.offerFiles },
          { label: `Version ${String(file.version)}` },
        ]}
        actions={
          <div className="d-flex flex-wrap gap-2">
            {button('Validate', 'Validate', () => void validate(file.id))}
            {button('Reprocess', 'Recheck fixed rows', () => void reprocess(file.id))}
            {button('Publish', 'Publish', () => setPublishing(true), true)}
          </div>
        }
      />
      <FormAlert message={actionError ? messageFor(actionError) : undefined} />
      {file.status === 'Received' && (
        <p className="alert alert-info">This file has not been validated yet. Validate it to check every row.</p>
      )}

      <nav aria-label="Offer file" className="mb-4">
        <ul className="nav nav-tabs">
          {tabs.map((item) => (
            <li key={item.value} className="nav-item">
              <Link
                to={paths.offerFile(file.id, item.value)}
                className={`nav-link ${tab === item.value ? 'active' : ''}`}
                aria-current={tab === item.value ? 'page' : undefined}
              >
                {item.label}
                {item.value === 'errors' && file.errorRows + file.duplicateRows > 0 && (
                  <span className="badge text-bg-danger ms-2">{formatNumber(file.errorRows + file.duplicateRows)}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {tab === 'overview' && <OverviewTab file={file} />}
      {(tab === 'rows' || tab === 'errors') && (
        <DataGrid
          key={tab}
          resource={offerFileRecordsResource(file.id)}
          label={tab === 'errors' ? 'Rows with errors' : 'Rows'}
          columns={recordColumns}
          rowKey={recordKey}
          defaultState={tab === 'errors' ? ERRORS_DEFAULT : undefined}
          searchPlaceholder="SASID, student, college, program or reason"
          emptyTitle={tab === 'errors' ? 'No rows with errors' : 'No rows match'}
        />
      )}
      {tab === 'offers' && (
        <DataGrid
          resource={offerFileOffersResource(file.id)}
          label="Offers from this file"
          columns={offerColumns}
          rowKey={offerKey}
          searchPlaceholder="Student, SASID, college or program"
          emptyTitle={file.status === 'Published' ? 'No offers match' : 'Offers appear once the file is published'}
        />
      )}
      {tab === 'history' && <HistoryTab id={file.id} />}

      {publishing && <PublishOffcanvas file={file} onClose={() => setPublishing(false)} />}
      {fixing && <FixRecordOffcanvas offerFileId={file.id} record={fixing} onClose={() => setFixing(null)} />}
    </>
  );
}

function OverviewTab({ file }: { file: OfferFileDetailDto }) {
  return (
    <div className="row g-4">
      <div className="col-6 col-lg-3">
        <StatCard label="Rows" value={file.totalRows} />
      </div>
      <div className="col-6 col-lg-3">
        <StatCard label="Valid" value={file.validRows} />
      </div>
      <div className="col-6 col-lg-3">
        <StatCard label="Errors" value={file.errorRows} to={paths.offerFile(file.id, 'errors')} />
      </div>
      <div className="col-6 col-lg-3">
        <StatCard label="Duplicates" value={file.duplicateRows} to={paths.offerFile(file.id, 'errors')} />
      </div>
      <div className="col-12 col-lg-6">
        <SectionCard title="Timeline">
          <ol className="list-unstyled mb-0">
            {file.timeline.map((step) => (
              <li key={step.step} className="d-flex gap-3 mb-3">
                <i
                  className={`bi ${step.at ? 'bi-check-circle-fill text-success' : 'bi-circle text-secondary'} fs-5`}
                  aria-hidden="true"
                />
                <div>
                  <span className="d-block fw-semibold">{step.step}</span>
                  <span className="d-block small text-secondary">
                    {step.at ? (
                      <>
                        <DateText value={step.at} />
                        {step.by && ` by ${step.by}`}
                      </>
                    ) : (
                      'Not yet'
                    )}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </SectionCard>
      </div>
      <div className="col-12 col-lg-6">
        <SectionCard title="What publishing did">
          {file.status === 'Published' || file.status === 'Superseded' ? (
            <dl className="row mb-0">
              <dt className="col-8">Offers created</dt>
              <dd className="col-4 text-end tabular-nums">{formatNumber(file.offersCreated)}</dd>
              <dt className="col-8">Offers updated</dt>
              <dd className="col-4 text-end tabular-nums">{formatNumber(file.offersUpdated)}</dd>
              <dt className="col-8">Offers superseded</dt>
              <dd className="col-4 text-end tabular-nums">{formatNumber(file.offersSuperseded)}</dd>
            </dl>
          ) : (
            <p className="text-secondary mb-0">Nothing yet. Students see no change until the file is published.</p>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

function PublishOffcanvas({ file, onClose }: { file: OfferFileDetailDto; onClose: () => void }) {
  const messageFor = useErrorMessage();
  const preview = useOfferFilePublishPreviewQuery(file.id);
  const [publish, published] = usePublishOfferFileMutation();

  const onPublish = async () => {
    const response = await publish(file.id);
    if (!('error' in response)) onClose();
  };

  return (
    <EditOffcanvas
      open
      title={`Publish version ${String(file.version)}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!preview.data || published.isLoading}
            aria-busy={published.isLoading}
            onClick={() => void onPublish()}
          >
            Publish to students
          </button>
        </>
      }
    >
      <FormAlert message={published.error ? messageFor(published.error) : undefined} />
      {preview.isLoading ? (
        <LoadingPlaceholder label="Working out what will change" lines={4} />
      ) : preview.error || !preview.data ? (
        <ErrorState error={preview.error} onRetry={() => void preview.refetch()} />
      ) : (
        <>
          <p>Students see these changes as soon as you publish. This cannot be undone.</p>
          <dl className="row">
            <dt className="col-8">New offers</dt>
            <dd className="col-4 text-end tabular-nums">{formatNumber(preview.data.toCreate)}</dd>
            <dt className="col-8">Offers updated</dt>
            <dd className="col-4 text-end tabular-nums">{formatNumber(preview.data.toUpdate)}</dd>
            <dt className="col-8">Offers withdrawn from students</dt>
            <dd className="col-4 text-end tabular-nums">{formatNumber(preview.data.toSupersede)}</dd>
            <dt className="col-8">Claimed offers left as they are</dt>
            <dd className="col-4 text-end tabular-nums">{formatNumber(preview.data.claimedUnchanged)}</dd>
          </dl>
          {preview.data.supersedesVersion !== null && (
            <p className="text-secondary">This replaces version {preview.data.supersedesVersion} as the current file.</p>
          )}
          {preview.data.errorRowsRemaining > 0 && (
            <p className="alert alert-warning">
              {formatNumber(preview.data.errorRowsRemaining)} rows still have errors. They are left out, and one work
              item is opened so they can be followed up.
            </p>
          )}
        </>
      )}
    </EditOffcanvas>
  );
}

function HistoryTab({ id }: { id: string }) {
  const history = useOfferFileHistoryQuery(id);
  return (
    <SectionCard title="History" description="Every change to this file and its rows. Newest first.">
      {history.isLoading ? (
        <LoadingPlaceholder label="Loading the history" lines={5} />
      ) : history.error || !history.data ? (
        <ErrorState error={history.error} onRetry={() => void history.refetch()} />
      ) : (
        <AuditTable entries={history.data} caption="Offer file history" />
      )}
    </SectionCard>
  );
}

const recordKey = (record: OfferFileRecordDto) => record.id;
const offerKey = (offer: ConsoleOfferRowDto) => offer.id;

function recordGridColumns(onFix: ((record: OfferFileRecordDto) => void) | null): GridColumn<OfferFileRecordDto>[] {
  const columns: GridColumn<OfferFileRecordDto>[] = [
    { field: 'rowNumber', header: 'Row', value: (record) => record.rowNumber, filter: 'number', width: 90 },
    {
      field: 'status',
      header: 'Status',
      value: (record) => record.status,
      render: (record) => <StatusBadge status={record.status} />,
      filter: 'values',
      groupable: true,
    },
    { field: 'sasid', header: 'SASID', value: (record) => record.sasid, filter: 'text' },
    {
      field: 'studentName',
      header: 'Student',
      value: (record) => record.studentName,
      render: (record) => record.studentName ?? <span className="text-secondary">No match</span>,
      filter: 'text',
    },
    {
      field: 'institutionCode',
      header: 'College',
      value: (record) => record.institutionCode,
      filter: 'values',
      groupable: true,
    },
    { field: 'programCode', header: 'Program', value: (record) => record.programCode, filter: 'text' },
    { field: 'offerType', header: 'Offer type', value: (record) => record.offerType, filter: 'values' },
    {
      field: 'errorMessages',
      header: 'Reasons',
      value: (record) => record.errorMessages.join('; '),
      render: (record) =>
        record.errorMessages.length > 0 ? (
          <ul className="list-unstyled small text-danger mb-0">
            {record.errorMessages.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        ) : (
          <span className="text-secondary">None</span>
        ),
      filter: 'text',
      sortable: false,
      width: 280,
    },
  ];
  if (onFix) {
    columns.push({
      field: 'actions',
      header: 'Actions',
      sortable: false,
      exportFields: [],
      align: 'end',
      render: (record) =>
        FIXABLE.has(record.status) ? (
          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            aria-label={`Fix row ${String(record.rowNumber)}`}
            onClick={() => onFix(record)}
          >
            Fix
          </button>
        ) : null,
    });
  }
  return columns;
}

const offerColumns: GridColumn<ConsoleOfferRowDto>[] = [
  {
    field: 'student.lastName',
    header: 'Student',
    value: (offer) => offer.student.displayName,
    render: (offer) => (
      <>
        {offer.student.lastName}, {offer.student.firstName}
        <span className="d-block small text-secondary">SASID ending {offer.student.sasidLast4}</span>
      </>
    ),
    filter: 'text',
    exportFields: ['student.lastName', 'student.firstName', 'student.sasidLast4'],
    width: 220,
  },
  {
    field: 'institution.code',
    header: 'College',
    value: (offer) => offer.institution.code,
    render: (offer) => offer.institution.shortName,
    filter: 'values',
    groupable: true,
  },
  { field: 'programName', header: 'Program', value: (offer) => offer.programName, filter: 'text' },
  {
    field: 'offerType',
    header: 'Offer type',
    value: (offer) => offer.offerType,
    render: (offer) => <StatusBadge status={offer.offerType} />,
    filter: 'values',
    groupable: true,
  },
  {
    field: 'status',
    header: 'Status',
    value: (offer) => offer.status,
    render: (offer) => <StatusBadge status={offer.status} />,
    filter: 'values',
    groupable: true,
  },
  {
    field: 'estimatedNetCost',
    header: 'Net cost',
    value: (offer) => offer.estimatedNetCost,
    render: (offer) => <MoneyText amount={offer.estimatedNetCost} label="sample figure" />,
    filter: 'number',
    align: 'end',
  },
  {
    field: 'issuedAt',
    header: 'Issued',
    value: (offer) => offer.issuedAt,
    render: (offer) => <DateText value={offer.issuedAt} format="date" />,
    filter: 'date',
  },
];
