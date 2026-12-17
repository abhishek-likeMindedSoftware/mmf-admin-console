import { zodResolver } from '@hookform/resolvers/zod';
import {
  type ApiError,
  type DocumentTemplateDto,
  EditOffcanvas,
  FormAlert,
  SelectField,
  SubmitButton,
  TextField,
  useErrorMessage,
} from '@mmf/shared';
import { useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { DOCUMENT_TEMPLATES_TAGS, documentTemplatesApi, uploadDocumentTemplate } from '@/api/documentTemplatesApi';
import { useAppDispatch } from '@/app/hooks';
import type { LanguageChoice } from '@/features/content/useLanguages';
import {
  TEMPLATE_CONTENT_TYPE,
  TEMPLATE_EXTENSION,
  TEMPLATE_TITLE_MAX,
  type UploadMode,
  type UploadTemplateForm,
  languagesByCode,
  uploadCodes,
  uploadLanguages,
  uploadTemplateSchema,
} from './documentTemplateRules';

const FORM_ID = 'document-template-upload-form';
/** The form fields the API can name in VALIDATION_FAILED. */
const FIELDS = ['code', 'language', 'title', 'file'] as const;

const TEXT: Record<UploadMode, { title: string; intro: string; none: string }> = {
  new: {
    title: 'New template',
    intro:
      'Add a letter in a language it does not have yet. The file becomes a draft. Students see nothing new until you publish it.',
    none: 'Every letter already exists in every language. Use Upload new version to change one.',
  },
  version: {
    title: 'Upload new version',
    intro:
      'The file becomes a draft. Students see nothing new until you publish it. A draft that is already there for the same template and language is replaced.',
    none: 'There are no letters yet. Use New template to add one.',
  },
};

export interface UploadDocumentTemplateOffcanvasProps {
  mode: UploadMode;
  /** Every version on the page, to offer only the template and language pairs that fit the mode. */
  templates: readonly DocumentTemplateDto[];
  languages: LanguageChoice[];
  onClose: () => void;
  onUploaded: (message: string) => void;
}

/**
 * New template or Upload new version: a DOCX for a code and language becomes that pair's Draft (an existing Draft is
 * replaced). New template offers only pairs with no version yet; Upload new version only pairs that exist.
 */
export function UploadDocumentTemplateOffcanvas({
  mode,
  templates,
  languages,
  onClose,
  onUploaded,
}: UploadDocumentTemplateOffcanvasProps) {
  const dispatch = useAppDispatch();
  const messageFor = useErrorMessage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const {
    register,
    handleSubmit,
    setError: setFieldError,
    setValue,
    control,
    formState: { errors },
  } = useForm<UploadTemplateForm>({
    resolver: zodResolver(uploadTemplateSchema),
    defaultValues: { code: '', language: '', title: '' },
  });
  const code = useWatch({ control, name: 'code' });
  const language = useWatch({ control, name: 'language' });

  const existing = useMemo(() => languagesByCode(templates), [templates]);
  const codeOptions = useMemo(() => uploadCodes(mode, existing, languages), [mode, existing, languages]);
  const languageOptions = useMemo(
    () =>
      code
        ? uploadLanguages(mode, code, existing, languages).map((choice) => ({ value: choice.code, label: choice.label }))
        : [],
    [mode, code, existing, languages],
  );

  // A language that does not fit the newly chosen template is cleared.
  useEffect(() => {
    if (language && !languageOptions.some((option) => option.value === language)) setValue('language', '');
  }, [language, languageOptions, setValue]);

  const onSubmit = async ({ code: chosenCode, language: chosenLanguage, title, file }: UploadTemplateForm) => {
    const chosen = file?.[0];
    if (!chosen) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadDocumentTemplate(
        { file: chosen, code: chosenCode, language: chosenLanguage, title: title.trim() },
        () => dispatch(documentTemplatesApi.util.invalidateTags(DOCUMENT_TEMPLATES_TAGS)),
      );
      onUploaded(
        uploaded.unknownPlaceholders.length > 0
          ? `Version ${String(uploaded.version)} was uploaded as a draft. Fix the unknown placeholders before you publish it.`
          : `Version ${String(uploaded.version)} was uploaded as a draft.`,
      );
      onClose();
    } catch (failure) {
      const apiError = failure as ApiError;
      const named = FIELDS.filter((field) => apiError.fieldErrors[field]?.[0]);
      named.forEach((field) => setFieldError(field, { message: apiError.fieldErrors[field]?.[0] }));
      if (named.length === 0) setError(apiError);
    } finally {
      setBusy(false);
    }
  };

  const text = TEXT[mode];
  const nothingLeft = codeOptions.length === 0;

  return (
    <EditOffcanvas
      open
      title={text.title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <SubmitButton
            form={FORM_ID}
            className="btn btn-primary"
            pending={busy}
            pendingLabel="Uploading"
            disabled={nothingLeft}
          >
            Upload
          </SubmitButton>
        </>
      }
    >
      <p className="text-secondary">{text.intro}</p>
      <FormAlert message={error ? messageFor(error) : undefined} />
      {nothingLeft ? (
        <p className="alert alert-info mb-0">{text.none}</p>
      ) : (
        <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
          <SelectField
            label="Template"
            placeholder="Choose a template"
            options={codeOptions.map((item) => ({ value: item.code, label: item.label }))}
            error={errors.code?.message}
            {...register('code')}
          />
          <SelectField
            label="Language"
            placeholder={code ? 'Choose a language' : 'Choose a template first'}
            options={languageOptions}
            error={errors.language?.message}
            {...register('language')}
          />
          <TextField label="Title" maxLength={TEMPLATE_TITLE_MAX} error={errors.title?.message} {...register('title')} />
          <TextField
            label="Word file"
            type="file"
            accept={`${TEMPLATE_EXTENSION},${TEMPLATE_CONTENT_TYPE}`}
            hint="A .docx file up to 10 MB, with the placeholders in square brackets."
            error={errors.file?.message}
            {...register('file')}
          />
        </form>
      )}
    </EditOffcanvas>
  );
}
