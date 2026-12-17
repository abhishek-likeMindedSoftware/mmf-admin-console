import { zodResolver } from '@hookform/resolvers/zod';
import {
  type ApiError,
  type ContentDetailDto,
  EditOffcanvas,
  FormAlert,
  LoadingPlaceholder,
  SelectField,
  SubmitButton,
  TextAreaField,
  TextField,
  useErrorMessage,
} from '@mmf/shared';
import { useEffect, useMemo } from 'react';
import { type FieldPath, useForm, useWatch } from 'react-hook-form';
import { useContentCodesQuery, useCreateContentMutation } from '@/api/contentApi';
import { BODY_MAX, type NewEmailTemplateForm, SUBJECT_MAX, newEmailTemplateSchema } from './contentTypes';
import { useLanguages } from './useLanguages';

const FORM_ID = 'new-email-template-form';
const FORM_FIELDS = new Set<string>(['code', 'language', 'subject', 'body']);

export interface NewEmailTemplateOffcanvasProps {
  /** Called with the new draft. */
  onDone: (draft: ContentDetailDto) => void;
  onClose: () => void;
}

/**
 * New email template: the first draft of a system email in a language it does not have yet. Only the codes the system sends
 * are offered, since a template with any other code would never be sent.
 */
export function NewEmailTemplateOffcanvas({ onDone, onClose }: NewEmailTemplateOffcanvasProps) {
  const messageFor = useErrorMessage();
  const codes = useContentCodesQuery('email-templates');
  const { languages, isLoading: languagesLoading } = useLanguages();
  const [create, created] = useCreateContentMutation();
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors },
  } = useForm<NewEmailTemplateForm>({
    resolver: zodResolver(newEmailTemplateSchema),
    defaultValues: { code: '', language: '', subject: '', body: '' },
  });
  const code = useWatch({ control, name: 'code' });
  const language = useWatch({ control, name: 'language' });

  // A code is offered while at least one language has no version of it.
  const open = useMemo(
    () =>
      (codes.data ?? []).filter((item) => languages.some((choice) => !item.languages.includes(choice.code))),
    [codes.data, languages],
  );
  const chosen = open.find((item) => item.code === code);
  const languageOptions = useMemo(
    () =>
      chosen
        ? languages
            .filter((choice) => !chosen.languages.includes(choice.code))
            .map((choice) => ({ value: choice.code, label: choice.label }))
        : [],
    [chosen, languages],
  );

  // A language the newly chosen code already has is cleared.
  useEffect(() => {
    if (language && !languageOptions.some((option) => option.value === language)) setValue('language', '');
  }, [language, languageOptions, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    const response = await create({
      type: 'email-templates',
      body: { code: values.code, language: values.language, subject: values.subject.trim(), body: values.body.trim() },
    });
    if (!('error' in response)) {
      onDone(response.data);
      return;
    }
    const problem = response.error as ApiError;
    for (const [key, messages] of Object.entries(problem.fieldErrors)) {
      const name = key.charAt(0).toLowerCase() + key.slice(1);
      if (FORM_FIELDS.has(name) && messages[0]) setError(name as FieldPath<NewEmailTemplateForm>, { message: messages[0] });
    }
  });

  const loading = codes.isLoading || languagesLoading;
  const nothingLeft = !loading && !codes.error && open.length === 0;

  return (
    <EditOffcanvas
      open
      title="New email template"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose} disabled={created.isLoading}>
            Cancel
          </button>
          <SubmitButton
            form={FORM_ID}
            className="btn btn-primary"
            pending={created.isLoading}
            pendingLabel="Creating"
            disabled={loading || nothingLeft}
          >
            Create draft
          </SubmitButton>
        </>
      }
    >
      <p>
        Choose the email the system sends and a language it does not have yet. This makes a draft. Nobody receives it until
        you publish it. To change an email that already exists, open it and create a new version.
      </p>
      <FormAlert message={codes.error ? messageFor(codes.error) : created.error ? messageFor(created.error) : undefined} />
      {loading ? (
        <LoadingPlaceholder label="Loading email templates" lines={4} />
      ) : nothingLeft ? (
        <p className="alert alert-info mb-0">Every system email already exists in every language.</p>
      ) : (
        <form id={FORM_ID} noValidate onSubmit={(event) => void onSubmit(event)}>
          <SelectField
            label="Template"
            placeholder="Choose a template"
            options={open.map((item) => ({ value: item.code, label: item.code }))}
            hint={chosen?.description ?? 'Only emails the system sends can be added.'}
            className="font-monospace"
            error={errors.code?.message}
            {...register('code')}
          />
          <SelectField
            label="Language"
            placeholder={chosen ? 'Choose a language' : 'Choose a template first'}
            options={languageOptions}
            error={errors.language?.message}
            {...register('language')}
          />
          <TextField
            label="Subject"
            maxLength={SUBJECT_MAX}
            autoComplete="off"
            error={errors.subject?.message}
            {...register('subject')}
          />
          <TextAreaField
            label="Email text (HTML)"
            hint="Use HTML, such as <p> for a paragraph. You can use merge fields such as {{preferred_name}} and {{portal_link}}; the next screen lists them with a preview."
            rows={8}
            maxLength={BODY_MAX}
            error={errors.body?.message}
            {...register('body')}
          />
        </form>
      )}
    </EditOffcanvas>
  );
}
