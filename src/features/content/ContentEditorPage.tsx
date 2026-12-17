import { zodResolver } from '@hookform/resolvers/zod';
import {
  type ApiError,
  CheckboxField,
  type ContentDetailDto,
  type ContentPreviewRequest,
  type ContentType,
  DateText,
  ErrorState,
  FormAlert,
  LoadingPlaceholder,
  PageHeader,
  SectionCard,
  SelectField,
  StatusBadge,
  TextAreaField,
  TextField,
  useDebouncedValue,
  useErrorMessage,
} from '@mmf/shared';
import { useMemo, useRef, useState } from 'react';
import { type FieldPath, useForm, useWatch } from 'react-hook-form';
import { Navigate, useNavigate, useParams } from 'react-router';
import {
  useContentItemQuery,
  useContentPreviewQuery,
  useNewContentVersionMutation,
  usePublishContentMutation,
  useRetireContentMutation,
  useUpdateContentMutation,
} from '@/api/contentApi';
import { paths } from '@/app/paths';
import { ConfirmOffcanvas } from '@/components/ConfirmOffcanvas';
import {
  BODY_MAX,
  type ContentForm,
  PAGE_MAX,
  PREVIEW_DEBOUNCE_MS,
  SORT_ORDER_MAX,
  SUBJECT_MAX,
  TITLE_MAX,
  VERSION_NOTE,
  contentFormValues,
  contentSchema,
  contentTypes,
  insertMergeField,
  isContentType,
  previewDocument,
  toUpdateRequest,
} from './contentTypes';
import { TranslateOffcanvas } from './TranslateOffcanvas';
import { useLanguageLabel } from './useLanguages';

const FORM_ID = 'content-editor-form';
const FORM_FIELDS = new Set<string>(['title', 'page', 'subject', 'body', 'isRequired', 'sortOrder', 'appliesTo', 'under18Only']);
const MERGE_FIELD_UNKNOWN = 'CONTENT_MERGE_FIELD_UNKNOWN';

const actionOf = (item: ContentDetailDto, action: string) => item.actions.find((entry) => entry.action === action);
const allowed = (item: ContentDetailDto, action: string) => actionOf(item, action)?.allowed ?? false;

/** The server's message for an unknown merge field names the fields; other errors use the console's wording. */
function useContentError() {
  const messageFor = useErrorMessage();
  return (error: unknown) => {
    const problem = error as ApiError | undefined;
    return problem?.errorCode === MERGE_FIELD_UNKNOWN && problem.message ? problem.message : messageFor(error);
  };
}

/** `/content/:type/:id` Content editor (plan section 11): the form, the merge fields and a live preview (Maya's data). */
export function ContentEditorPage() {
  const { type, id = '' } = useParams();
  const valid = isContentType(type);
  const item = useContentItemQuery({ type: valid ? type : 'blocks', id }, { skip: !valid });

  if (!valid) return <Navigate to={paths.contentRules} replace />;
  if (item.isLoading) return <LoadingPlaceholder label="Loading the content" lines={8} />;
  if (item.error || !item.data) return <ErrorState error={item.error} onRetry={() => void item.refetch()} />;
  // The key resets the form when another version opens.
  return <Editor key={item.data.id} type={type} item={item.data} />;
}

type Panel = 'publish' | 'translate' | 'retire' | null;
type MergeTarget = 'body' | 'subject';

function Editor({ type, item }: { type: ContentType; item: ContentDetailDto }) {
  const config = contentTypes[type];
  const navigate = useNavigate();
  const errorFor = useContentError();
  const languageLabel = useLanguageLabel();
  const [panel, setPanel] = useState<Panel>(null);
  const [saveNotice, setSaveNotice] = useState<string | undefined>(undefined);
  const [update, updated] = useUpdateContentMutation();
  const [newVersion, versioned] = useNewContentVersionMutation();
  const [publish, published] = usePublishContentMutation();
  const [retire, retired] = useRetireContentMutation();
  const editable = allowed(item, 'Edit');
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const subjectRef = useRef<HTMLInputElement | null>(null);
  const mergeTarget = useRef<MergeTarget>('body');

  const {
    register,
    handleSubmit,
    control,
    getValues,
    setValue,
    setError,
    formState: { errors, isDirty },
    reset,
  } = useForm<ContentForm>({ resolver: zodResolver(contentSchema(type)), defaultValues: contentFormValues(item) });

  const [body, subject] = useWatch({ control, name: ['body', 'subject'] });
  const request = useMemo<ContentPreviewRequest>(
    () => ({ type, body, subject: type === 'email-templates' ? subject : null, language: item.language }),
    [type, body, subject, item.language],
  );
  const previewArgs = useDebouncedValue(request, PREVIEW_DEBOUNCE_MS);
  const preview = useContentPreviewQuery(previewArgs, { skip: previewArgs.body.trim().length === 0 });

  const onSave = handleSubmit(async (values) => {
    setSaveNotice(undefined);
    const response = await update({ type, id: item.id, body: toUpdateRequest(type, values) });
    if (!('error' in response)) {
      reset(contentFormValues(response.data));
      setSaveNotice('Draft saved.');
      return;
    }
    const problem = response.error as ApiError;
    for (const [key, messages] of Object.entries(problem.fieldErrors)) {
      const name = key.charAt(0).toLowerCase() + key.slice(1);
      if (FORM_FIELDS.has(name) && messages[0]) setError(name as FieldPath<ContentForm>, { message: messages[0] });
    }
  });

  const onNewVersion = async () => {
    const response = await newVersion({ type, id: item.id });
    if ('data' in response && response.data) void navigate(paths.contentItem(type, response.data.id));
  };

  const onPublish = async () => {
    const response = await publish({ type, id: item.id });
    if (!('error' in response)) setPanel(null);
  };

  const onRetire = async () => {
    const response = await retire({ type, id: item.id });
    if (!('error' in response)) setPanel(null);
  };

  const insert = (field: string) => {
    const target = mergeTarget.current;
    const element = target === 'subject' ? subjectRef.current : bodyRef.current;
    const current = getValues(target);
    const start = element?.selectionStart ?? current.length;
    const next = insertMergeField(current, field, start, element?.selectionEnd ?? start);
    setValue(target, next.text, { shouldDirty: true });
    window.requestAnimationFrame(() => {
      element?.focus();
      element?.setSelectionRange(next.cursor, next.cursor);
    });
  };

  const bodyField = register('body');
  const subjectField = register('subject');
  const heading = `${item.key} v${String(item.version)}`;
  // Versions are numbered in order and the draft is always the newest, so the live version is the one before it.
  const replaces = item.version > 1 ? `Publishing replaces version ${String(item.version - 1)}. ` : '';

  return (
    <>
      <PageHeader
        title={item.key}
        subtitle={
          <span className="d-flex flex-wrap align-items-center gap-2">
            <span>{languageLabel(item.language)}</span>
            <span>Version {item.version}</span>
            <StatusBadge status={item.status} />
            {item.publishedAt && (
              <span className="text-secondary small">
                Published <DateText value={item.publishedAt} /> by {item.publishedBy}
              </span>
            )}
          </span>
        }
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Content & Rules', to: paths.contentRules },
          { label: config.title, to: paths.content(type) },
          { label: heading },
        ]}
        actions={
          <div className="d-flex flex-wrap gap-2">
            {allowed(item, 'Translate') && (
              <button type="button" className="btn btn-outline-primary" onClick={() => setPanel('translate')}>
                <i className="bi bi-translate me-1" aria-hidden="true" />
                Add translation
              </button>
            )}
            {allowed(item, 'NewVersion') && (
              <button
                type="button"
                className="btn btn-outline-primary"
                disabled={versioned.isLoading}
                aria-busy={versioned.isLoading}
                onClick={() => void onNewVersion()}
              >
                <i className="bi bi-pencil me-1" aria-hidden="true" />
                New version
              </button>
            )}
            {editable && (
              <button
                type="submit"
                form={FORM_ID}
                className="btn btn-outline-primary"
                disabled={updated.isLoading}
                aria-busy={updated.isLoading}
              >
                Save draft
              </button>
            )}
            {allowed(item, 'Retire') && (
              <button type="button" className="btn btn-outline-danger" onClick={() => setPanel('retire')}>
                <i className="bi bi-archive me-1" aria-hidden="true" />
                Retire
              </button>
            )}
            {allowed(item, 'Publish') && (
              <button type="button" className="btn btn-primary" disabled={isDirty} onClick={() => setPanel('publish')}>
                Publish
              </button>
            )}
          </div>
        }
      />
      <FormAlert message={versioned.error ? errorFor(versioned.error) : undefined} />
      {!editable && (
        <p className="alert alert-info">
          {item.status === 'Draft'
            ? actionOf(item, 'Edit')?.reason
            : item.status === 'Published'
              ? 'This version is live, so it cannot change.'
              : 'This version is retired and no longer used.'}
          {allowed(item, 'NewVersion') &&
            ' New version makes a draft copy to change. Students keep seeing this version until you publish it.'}
        </p>
      )}
      {editable && isDirty && allowed(item, 'Publish') && (
        <p className="text-secondary small">Save the draft before you publish it.</p>
      )}
      {(type === 'acknowledgments' || type === 'consents') && (
        <p className="alert alert-light border">{VERSION_NOTE}</p>
      )}

      <div className="row g-4">
        <div className="col-12 col-xl-6">
          <SectionCard title="Text" description={editable ? 'Changes are saved to this draft only.' : undefined}>
            <FormAlert message={updated.error ? errorFor(updated.error) : undefined} />
            <FormAlert message={saveNotice} tone="success" />
            <form id={FORM_ID} noValidate onSubmit={(event) => void onSave(event)}>
              <fieldset disabled={!editable}>
                <legend className="visually-hidden">{config.singular} text</legend>
                {type === 'blocks' && (
                  <>
                    <TextField
                      label="Title"
                      maxLength={TITLE_MAX}
                      error={errors.title?.message}
                      {...register('title')}
                    />
                    <TextField
                      label="Page"
                      hint="Where the block shows in the portal, such as claim or help."
                      maxLength={PAGE_MAX}
                      error={errors.page?.message}
                      {...register('page')}
                    />
                  </>
                )}
                {type === 'email-templates' && (
                  <TextField
                    label="Subject"
                    maxLength={SUBJECT_MAX}
                    error={errors.subject?.message}
                    {...subjectField}
                    ref={(element) => {
                      subjectField.ref(element);
                      subjectRef.current = element;
                    }}
                    onFocus={() => {
                      mergeTarget.current = 'subject';
                    }}
                  />
                )}
                <TextAreaField
                  label={config.bodyLabel}
                  hint={config.bodyHint}
                  rows={type === 'acknowledgments' || type === 'consents' ? 5 : 14}
                  maxLength={BODY_MAX}
                  className="font-monospace"
                  error={errors.body?.message}
                  {...bodyField}
                  ref={(element) => {
                    bodyField.ref(element);
                    bodyRef.current = element;
                  }}
                  onFocus={() => {
                    mergeTarget.current = 'body';
                  }}
                />
                {type === 'acknowledgments' && (
                  <>
                    <CheckboxField label="Students must accept it to claim a spot" {...register('isRequired')} />
                    <TextField
                      label="Position"
                      hint={`Lowest first, from 0 to ${String(SORT_ORDER_MAX)}. It sets the order in the claim's agreements step.`}
                      inputMode="numeric"
                      error={errors.sortOrder?.message}
                      {...register('sortOrder')}
                    />
                  </>
                )}
                {type === 'consents' && (
                  <>
                    <SelectField
                      label="Who gives it"
                      placeholder="Choose who gives the consent"
                      options={[
                        { value: 'Student', label: 'The student' },
                        { value: 'Guardian', label: 'A parent or guardian' },
                      ]}
                      error={errors.appliesTo?.message}
                      {...register('appliesTo')}
                    />
                    <CheckboxField label="Only for students under 18" {...register('under18Only')} />
                  </>
                )}
              </fieldset>
            </form>
            <SectionCard
              nested
              title="Merge fields"
              description={
                editable
                  ? 'Select a field to put it where the cursor is. The portal fills it in for each student.'
                  : 'The fields this text can use. The portal fills them in for each student.'
              }
            >
              <ul className="list-unstyled d-flex flex-wrap gap-2 mb-0">
                {item.mergeFields.map((field) => (
                  <li key={field}>
                    {editable ? (
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm font-monospace"
                        aria-label={`Insert the ${field} merge field`}
                        onClick={() => insert(field)}
                      >
                        {`{{${field}}}`}
                      </button>
                    ) : (
                      <code>{`{{${field}}}`}</code>
                    )}
                  </li>
                ))}
              </ul>
            </SectionCard>
          </SectionCard>
        </div>
        <div className="col-12 col-xl-6">
          <SectionCard title="Preview" description="With Maya Santos's details, as students will see it.">
            <div aria-live="polite" aria-busy={preview.isFetching}>
              {preview.error ? (
                <FormAlert message={errorFor(preview.error)} />
              ) : preview.data ? (
                <>
                  {preview.data.subject !== null && (
                    <p className="mb-2">
                      <span className="fw-semibold">Subject: </span>
                      {preview.data.subject}
                    </p>
                  )}
                  <iframe
                    title={`Preview of ${heading}`}
                    sandbox=""
                    srcDoc={previewDocument(preview.data.html)}
                    className="w-100 border rounded bg-white"
                    style={{ minHeight: '28rem' }}
                  />
                </>
              ) : preview.isFetching ? (
                <LoadingPlaceholder label="Loading the preview" lines={4} />
              ) : (
                <p className="text-secondary mb-0">Add some text to see the preview.</p>
              )}
            </div>
          </SectionCard>
        </div>
      </div>

      {panel === 'publish' && (
        <ConfirmOffcanvas
          title={`Publish ${heading}`}
          confirmLabel="Publish"
          busy={published.isLoading}
          error={published.error ? errorFor(published.error) : undefined}
          onClose={() => setPanel(null)}
          onConfirm={() => void onPublish()}
        >
          <p>{replaces}Students see it at once.</p>
        </ConfirmOffcanvas>
      )}
      {panel === 'retire' && (
        <ConfirmOffcanvas
          title={`Retire ${heading}`}
          confirmLabel="Retire"
          busy={retired.isLoading}
          error={retired.error ? errorFor(retired.error) : undefined}
          onClose={() => setPanel(null)}
          onConfirm={() => void onRetire()}
        >
          <p>
            Students stop seeing this acknowledgment at once, and it is no longer asked for in new claims. Claims already
            submitted keep what the student accepted. To bring it back, make a new version and publish it.
          </p>
        </ConfirmOffcanvas>
      )}
      {panel === 'translate' && (
        <TranslateOffcanvas
          type={type}
          item={item}
          onClose={() => setPanel(null)}
          onDone={(draft) => {
            setPanel(null);
            void navigate(paths.contentItem(type, draft.id));
          }}
        />
      )}
    </>
  );
}
