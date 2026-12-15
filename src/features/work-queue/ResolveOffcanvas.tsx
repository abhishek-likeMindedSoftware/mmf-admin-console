import { zodResolver } from '@hookform/resolvers/zod';
import { EditOffcanvas, FormAlert, TextAreaField, type WorkItemDetailDto, useErrorMessage } from '@mmf/shared';
import { useForm } from 'react-hook-form';
import { useResolveWorkItemMutation } from '@/api/workQueueApi';
import { NOTE_MAX, type ResolveForm, resolveSchema } from './workQueue';

const FORM_ID = 'resolve-work-item-form';

/** Closes a work item with the note the history keeps. */
export function ResolveOffcanvas({ item, onClose }: { item: WorkItemDetailDto; onClose: () => void }) {
  const messageFor = useErrorMessage();
  const [resolve, resolved] = useResolveWorkItemMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResolveForm>({ resolver: zodResolver(resolveSchema), defaultValues: { note: '' } });

  const onSubmit = async ({ note }: ResolveForm) => {
    const response = await resolve({ id: item.id, body: { note } });
    if (!('error' in response)) onClose();
  };

  return (
    <EditOffcanvas
      open
      title={`Resolve ${item.number}`}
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
            disabled={resolved.isLoading}
            aria-busy={resolved.isLoading}
          >
            Resolve
          </button>
        </>
      }
    >
      <FormAlert message={resolved.error ? messageFor(resolved.error) : undefined} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
        <TextAreaField
          label="Resolution note"
          hint="What was done, for whoever reads this item next."
          rows={4}
          maxLength={NOTE_MAX}
          error={errors.note?.message}
          {...register('note')}
        />
      </form>
    </EditOffcanvas>
  );
}
