import { zodResolver } from '@hookform/resolvers/zod';
import {
  type ApiError,
  CheckboxField,
  type ContentDetailDto,
  EditOffcanvas,
  FormAlert,
  TextAreaField,
  TextField,
  useErrorMessage,
} from '@mmf/shared';
import { type FieldPath, useForm } from 'react-hook-form';
import { useCreateContentMutation } from '@/api/contentApi';
import {
  BODY_MAX,
  type NewAcknowledgmentForm,
  SORT_ORDER_MAX,
  newAcknowledgmentSchema,
  toCreateRequest,
} from './contentTypes';

const FORM_ID = 'new-acknowledgment-form';
const FORM_FIELDS = new Set<string>(['code', 'body', 'isRequired', 'sortOrder']);

export interface NewAcknowledgmentOffcanvasProps {
  /** Called with the new draft. */
  onDone: (draft: ContentDetailDto) => void;
  onClose: () => void;
}

/** New acknowledgment: the first draft of a statement students accept when they claim a spot. */
export function NewAcknowledgmentOffcanvas({ onDone, onClose }: NewAcknowledgmentOffcanvasProps) {
  const messageFor = useErrorMessage();
  const [create, created] = useCreateContentMutation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<NewAcknowledgmentForm>({
    resolver: zodResolver(newAcknowledgmentSchema),
    defaultValues: { code: '', body: '', isRequired: true, sortOrder: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    const response = await create({ type: 'acknowledgments', body: toCreateRequest(values) });
    if (!('error' in response)) {
      onDone(response.data);
      return;
    }
    const problem = response.error as ApiError;
    for (const [key, messages] of Object.entries(problem.fieldErrors)) {
      const name = key.charAt(0).toLowerCase() + key.slice(1);
      if (FORM_FIELDS.has(name) && messages[0]) setError(name as FieldPath<NewAcknowledgmentForm>, { message: messages[0] });
    }
  });

  return (
    <EditOffcanvas
      open
      title="New acknowledgment"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form={FORM_ID}
            className="btn btn-primary"
            disabled={created.isLoading}
            aria-busy={created.isLoading}
          >
            Create draft
          </button>
        </>
      }
    >
      <p>
        This makes a draft. Students do not see it until you publish it. After that, every claim that is not yet
        submitted asks for it in the agreements step.
      </p>
      <FormAlert message={created.error ? messageFor(created.error) : undefined} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Code"
          hint="Lowercase letters, digits and underscores, such as media_release. It cannot change later."
          maxLength={40}
          autoComplete="off"
          className="font-monospace"
          error={errors.code?.message}
          {...register('code')}
        />
        <TextAreaField
          label="Text"
          hint="Plain text. You can use merge fields such as {{institution}} and {{term}}; the next screen lists them."
          rows={5}
          maxLength={BODY_MAX}
          error={errors.body?.message}
          {...register('body')}
        />
        <CheckboxField label="Students must accept it to claim a spot" {...register('isRequired')} />
        <TextField
          label="Position"
          hint={`Lowest first, from 0 to ${String(SORT_ORDER_MAX)}. Leave blank to put it last.`}
          inputMode="numeric"
          error={errors.sortOrder?.message}
          {...register('sortOrder')}
        />
      </form>
    </EditOffcanvas>
  );
}
