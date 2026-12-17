import {
  type ApiError,
  DateText,
  type DocumentTemplateAction,
  type DocumentTemplateDto,
  EmptyState,
  ErrorState,
  FormAlert,
  LoadingPlaceholder,
  PageHeader,
  SectionCard,
  StatusBadge,
  useErrorMessage,
} from '@mmf/shared';
import { useEffect, useRef, useState } from 'react';
import {
  downloadDocumentTemplate,
  previewDocumentTemplate,
  useDocumentTemplatesQuery,
  usePublishDocumentTemplateMutation,
} from '@/api/documentTemplatesApi';
import { type FetchedFileSource, saveFile } from '@/api/fileDownload';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { ConfirmOffcanvas } from '@/components/ConfirmOffcanvas';
import { DocumentPreviewModal } from '@/components/DocumentPreviewModal';
import { useLanguageLabel, useLanguages } from '@/features/content/useLanguages';
import { type UploadMode, templateCodeLabel } from './documentTemplateRules';
import { MergeFieldsPanel } from './MergeFieldsPanel';
import { UploadDocumentTemplateOffcanvas } from './UploadDocumentTemplateOffcanvas';

const actionOf = (template: DocumentTemplateDto, name: DocumentTemplateAction) =>
  template.actions.find((action) => action.action === name);

/**
 * `/document-templates` Document Templates (plan section 11): the DOCX letter templates by code and language. Staff download
 * and preview them; Program Administrators upload a new version as a draft and publish it.
 */
export function DocumentTemplatesPage() {
  const templates = useDocumentTemplatesQuery();
  const canEdit = useCan()('content.edit');
  const { languages } = useLanguages();
  const languageLabel = useLanguageLabel();
  const messageFor = useErrorMessage();
  const [uploading, setUploading] = useState<UploadMode | null>(null);
  const [publishing, setPublishing] = useState<DocumentTemplateDto | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [fileError, setFileError] = useState<ApiError | null>(null);
  const [working, setWorking] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState<{
    title: string;
    source: FetchedFileSource | null;
    loading: boolean;
    failed: boolean;
  } | null>(null);
  const source = useRef<FetchedFileSource | null>(null);
  // A close while the PDF is still loading must not show it afterwards.
  const attempt = useRef(0);

  const releasePreview = () => {
    source.current?.release();
    source.current = null;
  };
  useEffect(() => () => releasePreview(), []);

  const preview = async (template: DocumentTemplateDto, title: string) => {
    const mine = ++attempt.current;
    setFileError(null);
    setPreviewing({ title, source: null, loading: true, failed: false });
    try {
      const opened = await previewDocumentTemplate(template);
      if (mine !== attempt.current) {
        opened.release();
        return;
      }
      releasePreview();
      source.current = opened;
      setPreviewing({ title, source: opened, loading: false, failed: false });
    } catch (failure) {
      if (mine !== attempt.current) return;
      setPreviewing(null);
      setFileError(failure as ApiError);
    }
  };

  const closePreview = () => {
    attempt.current += 1;
    releasePreview();
    setPreviewing(null);
  };

  const runFileAction = async (key: string, work: () => Promise<void>) => {
    setWorking(key);
    setFileError(null);
    try {
      await work();
    } catch (failure) {
      setFileError(failure as ApiError);
    } finally {
      setWorking(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Document Templates"
        subtitle="The Word letters students receive: claim receipts, offer letters and withdrawal confirmations."
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Content & Rules', to: paths.contentRules },
          { label: 'Document Templates' },
        ]}
        actions={
          canEdit && (
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="btn btn-outline-primary" onClick={() => setUploading('version')}>
                <i className="bi bi-upload me-1" aria-hidden="true" />
                Upload new version
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setUploading('new')}>
                <i className="bi bi-plus-lg me-1" aria-hidden="true" />
                New template
              </button>
            </div>
          )
        }
      />
      <div className="row g-4">
        <div className="col-12 col-xl-8">
          <SectionCard
            title="Templates"
            description="Download the template, edit it in Word, keep the [square bracket] placeholders, then upload it as a new version."
          >
            <p className="mb-0" role="status">
              {notice && <span className="alert alert-success d-block mb-0">{notice}</span>}
            </p>
            <FormAlert message={fileError ? messageFor(fileError) : undefined} />
            {templates.isLoading ? (
              <LoadingPlaceholder label="Loading document templates" lines={6} />
            ) : templates.error ? (
              <ErrorState error={templates.error} onRetry={() => void templates.refetch()} />
            ) : !templates.data || templates.data.length === 0 ? (
              <EmptyState title="No document templates yet" icon="bi-file-earmark-word" />
            ) : (
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <caption className="visually-hidden">Document template versions</caption>
                  <thead>
                    <tr>
                      <th scope="col">Template</th>
                      <th scope="col">Language</th>
                      <th scope="col">Version</th>
                      <th scope="col">Status</th>
                      <th scope="col">Published</th>
                      <th scope="col">
                        <span className="visually-hidden">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {templates.data.map((template) => {
                      const name = `${templateCodeLabel(template.code)}, ${languageLabel(template.language)}, version ${String(template.version)}`;
                      const publish = actionOf(template, 'Publish');
                      return (
                        <tr key={template.id}>
                          <td>
                            <span className="d-block fw-semibold">{templateCodeLabel(template.code)}</span>
                            <span className="d-block small text-secondary font-monospace">{template.code}</span>
                            <span className="d-block small">{template.title}</span>
                          </td>
                          <td>{languageLabel(template.language)}</td>
                          <td className="tabular-nums">v{template.version}</td>
                          <td>
                            <StatusBadge status={template.status} />
                            {template.unknownPlaceholders.length > 0 && (
                              <span className="d-block small text-danger mt-1">
                                Unknown placeholders: {template.unknownPlaceholders.join(', ')}
                              </span>
                            )}
                          </td>
                          <td className="small">
                            {template.publishedAt ? (
                              <>
                                <DateText value={template.publishedAt} />
                                {template.publishedBy && <span className="d-block text-secondary">{template.publishedBy}</span>}
                              </>
                            ) : (
                              <>
                                <span className="d-block text-secondary">Not published</span>
                                <span className="d-block text-secondary">
                                  Uploaded <DateText value={template.uploadedAt} /> by {template.uploadedBy}
                                </span>
                              </>
                            )}
                          </td>
                          <td className="text-end">
                            <div className="d-inline-flex flex-wrap justify-content-end gap-2">
                              <button
                                type="button"
                                className="btn btn-outline-primary btn-sm"
                                aria-label={`Download DOCX of ${name}`}
                                disabled={working !== null}
                                aria-busy={working === `download-${template.id}`}
                                onClick={() =>
                                  void runFileAction(`download-${template.id}`, () => downloadDocumentTemplate(template))
                                }
                              >
                                <i className="bi bi-download me-1" aria-hidden="true" />
                                Download DOCX
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-primary btn-sm"
                                aria-label={`Preview PDF of ${name}`}
                                disabled={working !== null}
                                onClick={() => void preview(template, `${name}, preview`)}
                              >
                                <i className="bi bi-file-earmark-pdf me-1" aria-hidden="true" />
                                Preview PDF
                              </button>
                              {canEdit && template.status === 'Draft' && publish && (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  aria-label={`Publish ${name}`}
                                  disabled={!publish.allowed}
                                  title={publish.allowed ? undefined : (publish.reason ?? undefined)}
                                  onClick={() => setPublishing(template)}
                                >
                                  Publish
                                </button>
                              )}
                            </div>
                            {canEdit && template.status === 'Draft' && publish && !publish.allowed && publish.reason && (
                              <span className="d-block small text-secondary mt-1">{publish.reason}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        </div>
        <div className="col-12 col-xl-4">
          <MergeFieldsPanel />
        </div>
      </div>
      {previewing && (
        <DocumentPreviewModal
          title={previewing.title}
          contentType="application/pdf"
          src={previewing.source?.url ?? null}
          loading={previewing.loading}
          failed={previewing.failed}
          onDownload={() => previewing.source && saveFile(previewing.source.file)}
          onClose={closePreview}
        />
      )}
      {uploading && (
        <UploadDocumentTemplateOffcanvas
          mode={uploading}
          templates={templates.data ?? []}
          languages={languages}
          onClose={() => setUploading(null)}
          onUploaded={setNotice}
        />
      )}
      {publishing && (
        <PublishTemplateOffcanvas
          template={publishing}
          current={templates.data?.find(
            (item) =>
              item.status === 'Published' && item.code === publishing.code && item.language === publishing.language,
          )}
          languageLabel={languageLabel}
          onClose={() => setPublishing(null)}
          onPublished={setNotice}
        />
      )}
    </>
  );
}

interface PublishTemplateOffcanvasProps {
  template: DocumentTemplateDto;
  current: DocumentTemplateDto | undefined;
  languageLabel: (code: string) => string;
  onClose: () => void;
  onPublished: (message: string) => void;
}

/** Confirms publishing a draft: it replaces the Published version of the same template and language at once. */
function PublishTemplateOffcanvas({ template, current, languageLabel, onClose, onPublished }: PublishTemplateOffcanvasProps) {
  const messageFor = useErrorMessage();
  const [publish, published] = usePublishDocumentTemplateMutation();
  const name = `${templateCodeLabel(template.code)} (${languageLabel(template.language)})`;

  const onConfirm = async () => {
    const response = await publish(template.id);
    if ('error' in response) return;
    onPublished(`${name} version ${String(template.version)} is published.`);
    onClose();
  };

  return (
    <ConfirmOffcanvas
      title={`Publish version ${String(template.version)}`}
      confirmLabel="Publish"
      busy={published.isLoading}
      error={published.error ? messageFor(published.error) : undefined}
      onConfirm={() => void onConfirm()}
      onClose={onClose}
    >
      <p>
        {current
          ? `Publishing replaces version ${String(current.version)} of the ${name}. New letters use it at once.`
          : `Publishing makes this the ${name} that new letters use, at once.`}
      </p>
      <p className="text-secondary mb-0">Letters already sent to students do not change.</p>
    </ConfirmOffcanvas>
  );
}
