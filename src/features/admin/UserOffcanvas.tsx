import { zodResolver } from '@hookform/resolvers/zod';
import {
  type ApiError,
  CheckboxField,
  CheckboxGroup,
  type ConsoleUserDto,
  EditOffcanvas,
  FormAlert,
  ReasonField,
  type InstitutionRef,
  PasswordField,
  type RoleDto,
  SelectField,
  type TemporaryPasswordDto,
  TextField,
  useErrorMessage,
} from '@mmf/shared';
import { useMemo, useState } from 'react';
import { Controller, type FieldPath, useForm, useWatch } from 'react-hook-form';
import { useCreateUserMutation, useResetUserPasswordMutation, useUpdateUserMutation } from '@/api/adminApi';
import { PasswordRules } from '@/features/auth/PasswordRules';
import { EMAIL_MAX, NAME_MAX, PASSWORD_MAX, PHONE_MAX, USERNAME_MAX } from '@/features/auth/schemas';
import { USER_PASSWORD_RULE, type UserForm, userSchema } from './schemas';
import { TemporaryPasswordNotice } from './TemporaryPasswordNotice';

// API answers that belong to one field: shown under it as well as at the top.
const FIELD_FOR_CODE: Record<string, FieldPath<UserForm>> = {
  USER_EMAIL_TAKEN: 'email',
  USER_USERNAME_TAKEN: 'userName',
  AUTH_WEAK_PASSWORD: 'password',
  USER_INSTITUTION_REQUIRED: 'institutionCode',
  USER_ROLE_CONFLICT: 'roles',
  REASON_REQUIRED: 'reason',
};

const FORM_FIELDS = new Set<string>(['firstName', 'lastName', 'userName', 'email', 'phoneNumber', 'password', 'roles']);

const FORM_ID = 'user-form';
const SUPER_ADMIN = 'SuperAdministrator';

export interface UserOffcanvasProps {
  /** The user to edit, or null to add one. */
  user: ConsoleUserDto | null;
  roles: readonly RoleDto[];
  institutions: readonly InstitutionRef[];
  /** Only a Super Administrator (roles.manage) can give or take the Super Administrator role. */
  canGrantSuperAdmin: boolean;
  onClose: () => void;
}

/**
 * Add or edit a user, and reset their password (Security > Users). Adding sets the first password; after that the
 * password fields are gone: an administrator uses Reset password, and the user changes their own.
 */
export function UserOffcanvas({ user, roles, institutions, canGrantSuperAdmin, onClose }: UserOffcanvasProps) {
  const [createUser, created] = useCreateUserMutation();
  const [updateUser, updated] = useUpdateUserMutation();
  const [resetPassword, reset] = useResetUserPasswordMutation();
  const [result, setResult] = useState<{ heading: string; value: TemporaryPasswordDto } | null>(null);
  const messageFor = useErrorMessage();
  const error = created.error ?? updated.error ?? reset.error;
  const busy = created.isLoading || updated.isLoading || reset.isLoading;
  const isNew = !user;
  // The same permission as granting the Super Administrator role; the API enforces it.
  const canEditEmail = isNew || canGrantSuperAdmin;
  const resolver = useMemo(() => zodResolver(userSchema(isNew)), [isNew]);

  const {
    register,
    handleSubmit,
    control,
    trigger,
    getValues,
    setError,
    formState: { errors },
  } = useForm<UserForm>({
    resolver,
    defaultValues: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      userName: user?.userName ?? '',
      email: user?.email ?? '',
      phoneNumber: user?.phoneNumber ?? '',
      password: '',
      confirmPassword: '',
      mustChangePassword: true,
      roles: user?.roles.map((role) => role.key) ?? [],
      institutionCode: user?.institution?.code ?? '',
      isActive: user?.isActive ?? true,
      reason: '',
    },
  });

  const chosen = useWatch({ control, name: 'roles' });
  const password = useWatch({ control, name: 'password' });

  /** Puts the API's answer under its field, when it has one. */
  const showOnField = (problem: ApiError) => {
    const field = problem.errorCode ? FIELD_FOR_CODE[problem.errorCode] : undefined;
    if (field) setError(field, { message: messageFor(problem) });
    for (const [key, messages] of Object.entries(problem.fieldErrors)) {
      const name = key.charAt(0).toLowerCase() + key.slice(1);
      if (FORM_FIELDS.has(name) && messages[0]) setError(name as FieldPath<UserForm>, { message: messages[0] });
    }
  };
  const collegeRole = roles.some((role) => chosen.includes(role.key) && role.audience === 'Institution');

  const onSubmit = handleSubmit(async (values) => {
    // The API's rules, checked first so the message sits next to the field.
    const audiences = new Set(roles.filter((role) => values.roles.includes(role.key)).map((role) => role.audience));
    if (audiences.size > 1) {
      setError('roles', { message: 'College roles cannot be combined with staff roles.' });
      return;
    }
    if (collegeRole && !values.institutionCode) {
      setError('institutionCode', { message: 'Choose the college this user belongs to.' });
      return;
    }
    const institutionCode = collegeRole ? values.institutionCode : null;

    const phoneNumber = values.phoneNumber || null;

    if (!user) {
      const response = await createUser({
        firstName: values.firstName,
        lastName: values.lastName,
        userName: values.userName,
        email: values.email,
        phoneNumber,
        password: values.password,
        mustChangePassword: values.mustChangePassword,
        roles: values.roles,
        institutionCode,
        reason: values.reason,
      });
      if ('error' in response) showOnField(response.error as ApiError);
      else onClose();
      return;
    }
    const response = await updateUser({
      id: user.id,
      body: {
        firstName: values.firstName,
        lastName: values.lastName,
        email: canEditEmail ? values.email : null,
        phoneNumber,
        roles: values.roles,
        institutionCode,
        isActive: values.isActive,
        reason: values.reason,
      },
    });
    if ('error' in response) showOnField(response.error as ApiError);
    else onClose();
  });

  const onResetPassword = async () => {
    if (!user || !(await trigger('reason'))) return;
    const response = await resetPassword({ id: user.id, body: { reason: getValues('reason') } });
    if ('data' in response && response.data) setResult({ heading: 'Password reset', value: response.data });
  };

  const roleOptions = roles.map((role) => ({
    value: role.key,
    label: role.name,
    hint: `${role.audience === 'Institution' ? 'College role. ' : ''}${role.description}`,
    disabled: role.key === SUPER_ADMIN && !canGrantSuperAdmin,
  }));

  const footer = result ? (
    <button type="button" className="btn btn-primary" onClick={onClose}>
      Done
    </button>
  ) : (
    <div className="d-flex flex-wrap gap-2 w-100">
      {user && (
        <button
          type="button"
          className="btn btn-outline-secondary me-auto"
          disabled={busy}
          onClick={() => void onResetPassword()}
        >
          <i className="bi bi-key me-1" aria-hidden="true" />
          Reset password
        </button>
      )}
      <button type="button" className="btn btn-outline-secondary ms-auto" onClick={onClose}>
        Cancel
      </button>
      <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={busy} aria-busy={busy}>
        {user ? 'Save changes' : 'Add user'}
      </button>
    </div>
  );

  return (
    <EditOffcanvas open title={user ? `Edit ${user.displayName}` : 'Add user'} onClose={onClose} footer={footer}>
      {result ? (
        <TemporaryPasswordNotice heading={result.heading} result={result.value} />
      ) : (
        <>
          <FormAlert message={error ? messageFor(error) : undefined} />
          <form id={FORM_ID} noValidate onSubmit={(event) => void onSubmit(event)}>
            <div className="row g-3">
              <div className="col-sm-6">
                <TextField
                  label="First name"
                  autoComplete="off"
                  maxLength={NAME_MAX}
                  error={errors.firstName?.message}
                  {...register('firstName')}
                />
              </div>
              <div className="col-sm-6">
                <TextField
                  label="Last name"
                  autoComplete="off"
                  maxLength={NAME_MAX}
                  error={errors.lastName?.message}
                  {...register('lastName')}
                />
              </div>
            </div>
            <TextField
              label="Username"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={USERNAME_MAX}
              readOnly={!isNew}
              hint={
                isNew
                  ? 'They can sign in with this or the email. Letters, numbers, dots, hyphens and underscores.'
                  : 'The username cannot change.'
              }
              error={errors.userName?.message}
              {...register('userName')}
            />
            <TextField
              label="Email"
              type="email"
              autoComplete="off"
              maxLength={EMAIL_MAX}
              readOnly={!canEditEmail}
              hint={
                canEditEmail
                  ? 'They can sign in with this or the username.'
                  : 'Only a Super Administrator can change the email.'
              }
              error={errors.email?.message}
              {...register('email')}
            />
            <TextField
              label="Phone number (optional)"
              type="tel"
              autoComplete="off"
              maxLength={PHONE_MAX}
              error={errors.phoneNumber?.message}
              {...register('phoneNumber')}
            />
            {isNew && (
              <fieldset>
                <legend className="fs-6 fw-semibold">Password</legend>
                <PasswordField
                  label="Password"
                  autoComplete="new-password"
                  maxLength={PASSWORD_MAX}
                  hint={USER_PASSWORD_RULE}
                  error={errors.password?.message}
                  {...register('password')}
                />
                <PasswordRules value={password} />
                <PasswordField
                  label="Confirm password"
                  autoComplete="new-password"
                  maxLength={PASSWORD_MAX}
                  error={errors.confirmPassword?.message}
                  {...register('confirmPassword')}
                />
                <CheckboxField
                  label="Ask them to choose their own password at first sign-in"
                  hint="Give them this password in person or by phone, never by email."
                  {...register('mustChangePassword')}
                />
              </fieldset>
            )}
            <Controller
              control={control}
              name="roles"
              render={({ field }) => (
                <CheckboxGroup
                  legend="Roles"
                  hint="Staff roles see every college. A college role sees one college and cannot be combined with staff roles."
                  options={roleOptions}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.roles?.message}
                />
              )}
            />
            {collegeRole && (
              <SelectField
                label="College"
                placeholder="Choose a college"
                options={institutions.map((item) => ({ value: item.code, label: item.shortName }))}
                error={errors.institutionCode?.message}
                {...register('institutionCode')}
              />
            )}
            {user && (
              <CheckboxField asSwitch label="Active (an inactive user cannot sign in)" {...register('isActive')} />
            )}
            <ReasonField error={errors.reason?.message} {...register('reason')} />
          </form>
        </>
      )}
    </EditOffcanvas>
  );
}
