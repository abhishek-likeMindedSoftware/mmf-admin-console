import { zodResolver } from '@hookform/resolvers/zod';
import { EditOffcanvas, FormAlert, SelectField, type UserRef, type WorkItemRowDto, useErrorMessage } from '@mmf/shared';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useAssignWorkItemsMutation } from '@/api/workQueueApi';

const FORM_ID = 'assign-work-items-form';
const assignSchema = z.object({ userId: z.string().min(1, 'Choose who takes these items.') });
type AssignForm = z.infer<typeof assignSchema>;

export interface AssignOffcanvasProps {
  items: WorkItemRowDto[];
  /** Program Administrators and Operations Analysts (lookups.assignableUsers). */
  users: UserRef[];
  currentUserId: string | null;
  onDone: () => void;
  onClose: () => void;
}

/** Assigns the selected open items to one staff user; resolved items in the selection are refused by the API. */
export function AssignOffcanvas({ items, users, currentUserId, onDone, onClose }: AssignOffcanvasProps) {
  const messageFor = useErrorMessage();
  const [assign, assigned] = useAssignWorkItemsMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AssignForm>({
    resolver: zodResolver(assignSchema),
    defaultValues: { userId: users.some((user) => user.userId === currentUserId) ? (currentUserId ?? '') : '' },
  });

  const onSubmit = async ({ userId }: AssignForm) => {
    const response = await assign({ ids: items.map((item) => item.id), assignToUserId: userId });
    if (!('error' in response)) onDone();
  };

  return (
    <EditOffcanvas
      open
      title={`Assign ${String(items.length)} ${items.length === 1 ? 'item' : 'items'}`}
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
            disabled={assigned.isLoading}
            aria-busy={assigned.isLoading}
          >
            Assign
          </button>
        </>
      }
    >
      <p className="mb-2">{items.map((item) => item.number).join(', ')}</p>
      <FormAlert message={assigned.error ? messageFor(assigned.error) : undefined} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
        <SelectField
          label="Assign to"
          placeholder="Choose a person"
          options={users.map((user) => ({
            value: user.userId,
            label: user.userId === currentUserId ? `${user.displayName} (me)` : user.displayName,
          }))}
          error={errors.userId?.message}
          {...register('userId')}
        />
      </form>
    </EditOffcanvas>
  );
}
