import { zodResolver } from '@hookform/resolvers/zod';
import { type ApiError, EditOffcanvas, FormAlert, SelectField, TextField, useErrorMessage } from '@mmf/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { DOCUMENT_TEMPLATES_TAGS, documentTemplatesApi, uploadDocumentTemplate } from '@/api/documentTemplatesApi';
import { useAppDispatch } from '@/app/hooks';
import type { LanguageChoice } from '@/features/content/useLanguages';
import {
  TEMPLATE_CODES,
  TEMPLATE_CONTENT_TYPE,
  TEMPLATE_EXTENSION,
  TEMPLATE_TITLE_MAX,
  type UploadTemplateForm,
  uploadTemplateSchema,
} from './documentTemplateRules';

const FORM_ID = 'document-template-upload-form';
/** The form fields the API can name in VALIDATION_FAILED. */
const FIELDS = ['code', 'language', 'title', 'file'] as const;

export interface UploadDocumentTemplateOffcanvasProps {
  languages: LanguageChoice[];
  onClose: () => void;
  onUploaded: (message: string) => void;
}

/** Upload new version: a DOCX for a code and language becomes that pair's Draft (an existing Draft is replaced). */
export function UploadDocumentTemplateOffcanvas({ languages, onClose, onUploaded }: UploadDocumentTemplateOffcanvasProps) {
  const dispatch = useAppDispatch();
  const messageFor = useErrorMessage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const {
    register,
    handleSubmit,
    setError: setFieldError,
    formState: { errors },
  } = useForm<UploadTemplateForm>({
    resolver: zodResolver(uploadTemplateSchema),
    defaultValues: { code: '', language: 'en', title: '' },
  });

  const onSubmit = async ({ code, language, title, file }: UploadTemplateForm) => {
    const chosen = file?.[0];
    if (!chosen) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadDocumentTemplate({ file: chosen, code, language, title: title.trim() }, () =>
        dispatch(documentTemplatesApi.util.invalidateTags(DOCUMENT_TEMPLATES_TAGS)),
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

  return (
    <EditOffcanvas
      open
      title="Upload new version"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={busy} aria-busy={busy}>
            Upload
          </button>
        </>
      }
    >
      <p className="text-secondary">
        The file becomes a draft. Students see nothing new until you publish it. A draft that is already there for the same
        template and language is replaced.
      </p>
      <FormAlert message={error ? messageFor(error) : undefined} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
        <SelectField
          label="Template"
          placeholder="Choose a template"
          options={TEMPLATE_CODES.map((item) => ({ value: item.code, label: item.label }))}
          error={errors.code?.message}
          {...register('code')}
        />
        <SelectField
          label="Language"
          placeholder="Choose a language"
          options={languages.map((language) => ({ value: language.code, label: language.label }))}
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
    </EditOffcanvas>
  );
}
