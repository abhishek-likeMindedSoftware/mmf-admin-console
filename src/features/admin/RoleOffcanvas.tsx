import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckboxGroup,
  EditOffcanvas,
  FormAlert,
  ReasonField,
  type RoleDto,
  SelectField,
  TextAreaField,
  TextField,
  useErrorMessage,
} from '@mmf/shared';
import { Controller, useForm } from 'react-hook-form';
import { useCreateRoleMutation, useUpdateRoleMutation } from '@/api/adminApi';
import { permissionCatalog } from '@/auth/permissions';
import { DESCRIPTION_MAX, type RoleForm, ROLE_NAME_MAX, roleSchema } from './schemas';

const FORM_ID = 'role-form';

const audienceOptions = [
  { value: 'Staff', label: 'DHE staff (sees every college)' },
  { value: 'Institution', label: 'College users (see their own college only)' },
] as const;

export interface RoleOffcanvasProps {
  /** The role to edit or view, or null to add one. */
  role: RoleDto | null;
  /** roles.manage: without it the role opens read only. */
  canManage: boolean;
  onClose: () => void;
}

/** Add, edit or view a role and its permissions (Security > Roles). Super Administrator always opens read only. */
export function RoleOffcanvas({ role, canManage, onClose }: RoleOffcanvasProps) {
  const [createRole, created] = useCreateRoleMutation();
  const [updateRole, updated] = useUpdateRoleMutation();
  const messageFor = useErrorMessage();
  const error = created.error ?? updated.error;
  const busy = created.isLoading || updated.isLoading;
  const readOnly = !canManage || !!role?.isLocked;
  const audienceLocked = !!role && (role.isSystem || role.userCount > 0);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<RoleForm>({
    resolver: zodResolver(roleSchema),
    defaultValues: {
      name: role?.name ?? '',
      description: role?.description ?? '',
      audience: role?.audience ?? 'Staff',
      permissions: role?.permissions ?? [],
      reason: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    const response = role ? await updateRole({ key: role.key, body: values }) : await createRole(values);
    if (!('error' in response)) onClose();
  });

  const title = role ? (readOnly ? role.name : `Edit ${role.name}`) : 'Add role';
  const footer = readOnly ? (
    <button type="button" className="btn btn-primary" onClick={onClose}>
      Close
    </button>
  ) : (
    <>
      <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
        Cancel
      </button>
      <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={busy} aria-busy={busy}>
        {role ? 'Save changes' : 'Add role'}
      </button>
    </>
  );

  return (
    <EditOffcanvas open title={title} onClose={onClose} footer={footer} width={640}>
      {role?.isLocked && (
        <p className="alert alert-info">
          The Super Administrator role always has every permission, so nobody can lock themselves out. It cannot be
          changed.
        </p>
      )}
      {!canManage && !role?.isLocked && (
        <p className="alert alert-info">
          Only a Super Administrator can change roles. You can see what this role allows.
        </p>
      )}
      <FormAlert message={error ? messageFor(error) : undefined} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void onSubmit(event)}>
        <fieldset disabled={readOnly}>
          <TextField label="Role name" maxLength={ROLE_NAME_MAX} error={errors.name?.message} {...register('name')} />
          <TextAreaField
            label="Description"
            hint="One line about who has this role."
            rows={2}
            maxLength={DESCRIPTION_MAX}
            error={errors.description?.message}
            {...register('description')}
          />
          <SelectField
            label="Who it is for"
            options={audienceOptions}
            disabled={audienceLocked}
            hint={audienceLocked ? 'Built-in roles, and roles given to users, keep who they are for.' : undefined}
            error={errors.audience?.message}
            {...register('audience')}
          />
          <h3 className="h6 fw-semibold mt-4 mb-2">Permissions</h3>
          <Controller
            control={control}
            name="permissions"
            render={({ field }) => (
              <>
                {permissionCatalog.map((group) => {
                  const keys = group.permissions.map((permission) => permission.key as string);
                  return (
                    <CheckboxGroup
                      key={group.group}
                      compact
                      legend={group.group}
                      options={group.permissions.map((permission) => ({
                        value: permission.key,
                        label: permission.label,
                      }))}
                      value={field.value.filter((key) => keys.includes(key))}
                      onChange={(next) =>
                        field.onChange([...field.value.filter((key) => !keys.includes(key)), ...next])
                      }
                    />
                  );
                })}
                {errors.permissions?.message && (
                  <div className="invalid-feedback d-block mb-3">{errors.permissions.message}</div>
                )}
              </>
            )}
          />
          {!readOnly && <ReasonField error={errors.reason?.message} {...register('reason')} />}
        </fieldset>
      </form>
    </EditOffcanvas>
  );
}
