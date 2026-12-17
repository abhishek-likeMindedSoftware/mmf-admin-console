import { zodResolver } from '@hookform/resolvers/zod';
import {
  EditOffcanvas,
  FormAlert,
  type ProfileTemplateDetailDto,
  type SaveProfileTemplateRequest,
  SelectField,
  TextAreaField,
  TextField,
  useErrorMessage,
} from '@mmf/shared';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { useLookupsQuery } from '@/api/adminApi';
import {
  useCreateProfileTemplateMutation,
  useProfileTemplatesQuery,
  useUpdateProfileTemplateMutation,
} from '@/api/profileTemplatesApi';
import { paths } from '@/app/paths';
import { audienceLabels, purposeLabels, toKey } from './labels';
import { CODE_MAX, NAME_MAX, TEXT_MAX, type TemplateForm, templateSchema } from './schemas';

const FORM_ID = 'template-form';

// Claim questions are made and changed on Our Claim Questions, never here.
const purposeOptions = Object.entries(purposeLabels)
  .filter(([value]) => value !== 'ClaimQuestions')
  .map(([value, label]) => ({ value, label }));
const audienceOptions = Object.entries(audienceLabels).map(([value, label]) => ({ value, label }));

export interface TemplateOffcanvasProps {
  /** The draft whose details to edit, or null for a new template. */
  template: ProfileTemplateDetailDto | null;
  onClose: () => void;
}

/** New template, or a draft's details: code, name, purpose, who it is for, term and college. */
export function TemplateOffcanvas({ template, onClose }: TemplateOffcanvasProps) {
  const navigate = useNavigate();
  const lookups = useLookupsQuery();
  const existing = useProfileTemplatesQuery(undefined, { skip: !!template });
  const [createTemplate, created] = useCreateProfileTemplateMutation();
  const [updateTemplate, updated] = useUpdateProfileTemplateMutation();
  const messageFor = useErrorMessage();
  const error = created.error ?? updated.error;
  const busy = created.isLoading || updated.isLoading;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    getFieldState,
    formState: { errors },
  } = useForm<TemplateForm>({
    resolver: zodResolver(templateSchema),
    defaultValues: {
      code: template?.code ?? '',
      name: template?.name ?? '',
      description: template?.description ?? '',
      purpose: template?.purpose ?? 'Profile',
      audience: template?.audience ?? 'Student',
      termCode: template?.termCode ?? '',
      institutionCode: template?.institutionCode ?? '',
      copyFromId: '',
    },
  });

  const purpose = watch('purpose');
  const name = watch('name');
  const isClaim = purpose === 'ClaimQuestions';

  // Claim questions are always for students; only they can be for one college.
  useEffect(() => {
    if (isClaim) setValue('audience', 'Student');
    else setValue('institutionCode', '');
  }, [isClaim, setValue]);

  // Suggest a code from the name until the code is typed in.
  useEffect(() => {
    if (!template && !getFieldState('code').isDirty) setValue('code', toKey(name).slice(0, CODE_MAX));
  }, [name, template, getFieldState, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    const body: SaveProfileTemplateRequest = {
      code: values.code,
      name: values.name,
      description: values.description || null,
      purpose: values.purpose,
      audience: values.audience,
      termCode: values.termCode || null,
      institutionCode: values.institutionCode || null,
      sectionIds: template ? template.sections.map((placement) => placement.sectionId) : [],
      copyFromId: values.copyFromId || null,
    };
    if (template) {
      const response = await updateTemplate({ id: template.id, body });
      if (!('error' in response)) onClose();
      return;
    }
    const response = await createTemplate(body);
    if ('data' in response && response.data) {
      onClose();
      void navigate(paths.profileTemplate(response.data.id));
    }
  });

  const copyOptions = (existing.data?.items ?? []).map((row) => ({
    value: row.id,
    label: `${row.name} (v${String(row.version)}, ${row.status.toLowerCase()})`,
  }));

  return (
    <EditOffcanvas
      open
      title={template ? 'Template details' : 'New template'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={busy} aria-busy={busy}>
            {template ? 'Save details' : 'Create template'}
          </button>
        </>
      }
    >
      <FormAlert message={error ? messageFor(error) : undefined} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField label="Name" maxLength={NAME_MAX} error={errors.name?.message} {...register('name')} />
        <TextField
          label="Code"
          hint="Stays the same across versions. Lowercase letters, numbers and underscores."
          maxLength={CODE_MAX}
          readOnly={!!template}
          className="font-monospace"
          error={errors.code?.message}
          {...register('code')}
        />
        <TextAreaField
          label="Description"
          hint="Staff only."
          rows={2}
          maxLength={TEXT_MAX}
          error={errors.description?.message}
          {...register('description')}
        />
        <SelectField
          label="Purpose"
          options={purposeOptions}
          hint="The student or guardian profile. Claim questions are managed on Our Claim Questions."
          error={errors.purpose?.message}
          {...register('purpose')}
        />
        <SelectField
          label="Who answers it"
          options={isClaim ? audienceOptions.filter((option) => option.value === 'Student') : audienceOptions}
          hint={isClaim ? 'Claim questions are always for students.' : undefined}
          error={errors.audience?.message}
          {...register('audience')}
        />
        <SelectField
          label="Term"
          placeholder="Every term (the default)"
          options={(lookups.data?.terms ?? []).map((term) => ({ value: term.code, label: term.name }))}
          error={errors.termCode?.message}
          {...register('termCode')}
        />
        {isClaim && (
          <SelectField
            label="College"
            placeholder="Every college"
            options={(lookups.data?.institutions ?? []).map((item) => ({ value: item.code, label: item.shortName }))}
            error={errors.institutionCode?.message}
            {...register('institutionCode')}
          />
        )}
        {!template && (
          <SelectField
            label="Start from"
            placeholder="A blank template"
            options={copyOptions}
            hint="A copy starts with the same sections."
            {...register('copyFromId')}
          />
        )}
      </form>
    </EditOffcanvas>
  );
}
