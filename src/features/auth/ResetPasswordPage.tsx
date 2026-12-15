import { zodResolver } from '@hookform/resolvers/zod';
import { FormAlert, PasswordField, SubmitButton, useErrorMessage } from '@mmf/shared';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router';
import { useResetPasswordMutation } from '@/api/authApi';
import { consoleErrorMessages } from '@/api/errorMessages';
import { paths } from '@/app/paths';
import { AuthHeading } from './AuthHeading';
import { PasswordRules } from './PasswordRules';
import { PASSWORD_MAX, PASSWORD_RULE, type ResetPasswordForm, resetPasswordSchema } from './schemas';

/** `/reset-password?token=`: the link from the reset email. */
export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token')?.trim() ?? '';
  const [resetPassword, { isLoading, isSuccess, error }] = useResetPasswordMutation();
  const messageFor = useErrorMessage();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ResetPasswordForm>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });
  const newPassword = useWatch({ control, name: 'newPassword' });

  const onSubmit = handleSubmit(async ({ newPassword }) => {
    await resetPassword({ token, newPassword });
  });

  return (
    <>
      <AuthHeading
        title="Reset password"
        lead={token && !isSuccess ? 'Choose a new password for your account.' : undefined}
      />
      {!token ? (
        <FormAlert message={consoleErrorMessages.AUTH_TOKEN_INVALID} />
      ) : isSuccess ? (
        <FormAlert tone="success" message="Your password is changed. Sign in with your new password." />
      ) : (
        <>
          <FormAlert message={error ? messageFor(error) : undefined} />
          <form noValidate onSubmit={(event) => void onSubmit(event)}>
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
              Save new password
            </SubmitButton>
          </form>
        </>
      )}
      <p className="mt-3 mb-0 text-center">
        <Link to={paths.login}>{isSuccess ? 'Sign in' : 'Back to sign in'}</Link>
      </p>
    </>
  );
}
