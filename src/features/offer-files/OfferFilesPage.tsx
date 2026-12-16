import { DateText, FormAlert, type OfferFileRowDto, PageHeader, StatusBadge, formatNumber, useErrorMessage, type ApiError } from '@mmf/shared';
import { useState } from 'react';
import { useLookupsQuery } from '@/api/adminApi';
import { fetchFile, saveFile } from '@/api/fileDownload';
import { OFFER_FILES_GRID_RESOURCE } from '@/api/offerFilesApi';
import { OfferFileRoutes } from '@/api/routes';
import { paths } from '@/app/paths';
import { DataGrid, type GridColumn, type GridView } from '@/components/grid';
import { UploadOfferFileOffcanvas } from './UploadOfferFileOffcanvas';

const columns: GridColumn<OfferFileRowDto>[] = [
  {
    field: 'version',
    header: 'Version',
    value: (file) => file.version,
    render: (file) => (
      <>
        Version {file.version}
        {file.isCurrent && <span className="d-block small text-secondary fw-normal">Current</span>}
      </>
    ),
    filter: 'number',
    exportFields: ['version', 'isCurrent'],
    width: 120,
  },
  { field: 'fileName', header: 'File name', value: (file) => file.fileName, filter: 'text', width: 240 },
  {
    field: 'term.code',
    header: 'Term',
    value: (file) => file.term.code,
    render: (file) => file.term.name,
    filter: 'values',
    groupable: true,
  },
  {
    field: 'status',
    header: 'Status',
    value: (file) => file.status,
    render: (file) => <StatusBadge status={file.status} />,
    filter: 'values',
    groupable: true,
  },
  { field: 'totalRows', header: 'Rows', value: (file) => file.totalRows, filter: 'number', align: 'end' },
  { field: 'validRows', header: 'Valid', value: (file) => file.validRows, filter: 'number', align: 'end' },
  {
    field: 'errorRows',
    header: 'Errors',
    value: (file) => file.errorRows,
    render: (file) =>
      file.errorRows + file.duplicateRows > 0 ? (
        <span className="text-danger fw-semibold">
          {formatNumber(file.errorRows)}
          {file.duplicateRows > 0 && (
            <span className="d-block small fw-normal">{formatNumber(file.duplicateRows)} duplicates</span>
          )}
        </span>
      ) : (
        '0'
      ),
    filter: 'number',
    exportFields: ['errorRows', 'duplicateRows'],
    align: 'end',
  },
  { field: 'uploadedBy', header: 'Uploaded by', value: (file) => file.uploadedBy, filter: 'values' },
  {
    field: 'receivedAt',
    header: 'Uploaded on',
    value: (file) => file.receivedAt,
    render: (file) => <DateText value={file.receivedAt} />,
    filter: 'date',
  },
  {
    field: 'publishedAt',
    header: 'Published on',
    value: (file) => file.publishedAt,
    render: (file) => <DateText value={file.publishedAt} empty="Not published" />,
    filter: 'date',
  },
];

const views: GridView[] = [
  { key: 'all', label: 'All files', state: {} },
  { key: 'current', label: 'Current', state: { filters: [{ field: 'isCurrent', op: 'in', values: ['true'] }] } },
  {
    key: 'to-publish',
    label: 'Waiting to publish',
    state: { filters: [{ field: 'status', op: 'in', values: ['Received', 'Validated'] }] },
  },
];

const rowKey = (file: OfferFileRowDto) => file.id;
const rowHref = (file: OfferFileRowDto) => paths.offerFile(file.id);

/** `/offer-files` Offer Files (DHE_CONSOLE_PLAN.md section 11, C5): every uploaded version, newest first, and upload. */
export function OfferFilesPage() {
  const lookups = useLookupsQuery();
  const [uploading, setUploading] = useState(false);
  const [downloadError, setDownloadError] = useState<ApiError | null>(null);
  const messageFor = useErrorMessage();

  const downloadTemplate = async () => {
    setDownloadError(null);
    try {
      saveFile(await fetchFile(OfferFileRoutes.template, 'offer-file-template.csv'));
    } catch (failure) {
      setDownloadError(failure as ApiError);
    }
  };

  return (
    <>
      <PageHeader
        title="Offer Files"
        subtitle="The files colleges send with their offers. Upload, check the rows, then publish to students."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Offer Files' }]}
        actions={
          <>
            <button type="button" className="btn btn-outline-secondary me-2" onClick={() => void downloadTemplate()}>
              <i className="bi bi-download me-1" aria-hidden="true" />
              Download template
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!lookups.data}
              onClick={() => setUploading(true)}
            >
              <i className="bi bi-upload me-1" aria-hidden="true" />
              Upload file
            </button>
          </>
        }
      />
      <FormAlert message={downloadError ? messageFor(downloadError) : undefined} />
      <DataGrid
        resource={OFFER_FILES_GRID_RESOURCE}
        label="Offer files"
        columns={columns}
        rowKey={rowKey}
        rowHref={rowHref}
        views={views}
        searchPlaceholder="File name, term or uploader"
        emptyTitle="No offer files match"
      />
      {uploading && lookups.data && (
        <UploadOfferFileOffcanvas terms={lookups.data.terms} onClose={() => setUploading(false)} />
      )}
    </>
  );
}
