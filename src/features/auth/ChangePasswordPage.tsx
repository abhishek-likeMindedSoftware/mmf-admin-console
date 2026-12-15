import { zodResolver } from '@hookform/resolvers/zod';
import { FormAlert, PasswordField, SubmitButton, useErrorMessage } from '@mmf/shared';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { useChangePasswordMutation, useSignOutMutation } from '@/api/authApi';
import { useAppSelector } from '@/app/hooks';
import { paths } from '@/app/paths';
import { selectUser } from '@/auth/sessionSlice';
import { AuthHeading } from './AuthHeading';
import { PasswordRules } from './PasswordRules';
import { type ChangePasswordForm, changePasswordSchema, PASSWORD_MAX, PASSWORD_RULE } from './schemas';

/**
 * `/change-password`. At first sign-in (`mustChangePassword`) it is "Set up your account": the user replaces the
 * temporary password their administrator gave them, and can open nothing else until they do. From the account menu
 * it is a plain password change.
 */
export function ChangePasswordPage() {
  const user = useAppSelector(selectUser);
  const navigate = useNavigate();
  const [changePassword, { error, isLoading }] = useChangePasswordMutation();
  const [signOut] = useSignOutMutation();
  const messageFor = useErrorMessage();
  const setup = user?.mustChangePassword ?? false;
  const firstName = user?.displayName.split(' ')[0] ?? '';
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ChangePasswordForm>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });
  const newPassword = useWatch({ control, name: 'newPassword' });

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword: password }) => {
    const result = await changePassword({ currentPassword, newPassword: password });
    if (!('error' in result)) await navigate(paths.overview, { replace: true });
  });

  return (
    <>
      <AuthHeading
        title={setup ? 'Set up your account' : 'Change password'}
        lead={
          setup
            ? `Welcome${firstName ? `, ${firstName}` : ''}. Your administrator gave you a temporary password. Choose your own password to continue.`
            : 'Enter your current password, then choose a new one.'
        }
      />
      {user && (
        <p className="small text-secondary mb-3">
          Signed in as <span className="fw-semibold text-body">{user.email}</span>
        </p>
      )}
      <FormAlert message={error ? messageFor(error) : undefined} />
      <form noValidate onSubmit={(event) => void onSubmit(event)}>
        <PasswordField
          label={setup ? 'Temporary password' : 'Current password'}
          autoComplete="current-password"
          maxLength={PASSWORD_MAX}
          error={errors.currentPassword?.message}
          {...register('currentPassword')}
        />
        <PasswordField
          label="New password"
          autoComplete="new-password"
          hint={PASSWORD_RULE}
          maxLength={PASSWORD_MAX}
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
        <PasswordRules value={newPassword} />
        <PasswordField
          label="Confirm new password"
          autoComplete="new-password"
          maxLength={PASSWORD_MAX}
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <SubmitButton pending={isLoading} pendingLabel="Saving">
          {setup ? 'Save and continue' : 'Change password'}
        </SubmitButton>
      </form>
      <p className="mt-3 mb-0 text-center">
        {setup ? (
          <button type="button" className="btn btn-link p-0 align-baseline" onClick={() => void signOut()}>
            Not you? Sign out
          </button>
        ) : (
          <Link to={paths.overview}>Back to the console</Link>
        )}
      </p>
    </>
  );
}
