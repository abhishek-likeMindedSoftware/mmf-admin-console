import { zodResolver } from '@hookform/resolvers/zod';
import { FormAlert, SubmitButton, TextField, useErrorMessage } from '@mmf/shared';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { useForgotPasswordMutation } from '@/api/authApi';
import { paths } from '@/app/paths';
import { AuthHeading } from './AuthHeading';
import { EMAIL_MAX, type ForgotPasswordForm, forgotPasswordSchema } from './schemas';

/** `/forgot-password`. The API always answers 200, so the page never reveals whether an account exists. */
export function ForgotPasswordPage() {
  const [forgotPassword, { isLoading, isSuccess, error }] = useForgotPasswordMutation();
  const messageFor = useErrorMessage();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordForm>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } });

  const onSubmit = handleSubmit(async (values) => {
    await forgotPassword(values);
  });

  return (
    <>
      <AuthHeading
        title="Forgot password"
        lead={isSuccess ? undefined : 'Enter your email and we will send you a link to choose a new password.'}
      />
      {isSuccess ? (
        <FormAlert tone="success" message="If an account uses that email, we sent it a link to reset the password." />
      ) : (
        <>
          <FormAlert message={error ? messageFor(error) : undefined} />
          <form noValidate onSubmit={(event) => void onSubmit(event)}>
            <TextField
              label="Email"
              type="email"
              autoComplete="username"
              maxLength={EMAIL_MAX}
              error={errors.email?.message}
              {...register('email')}
            />
            <SubmitButton pending={isLoading} pendingLabel="Sending">
              Send the link
            </SubmitButton>
          </form>
        </>
      )}
      <p className="mt-3 mb-0 text-center">
        <Link to={paths.login}>Back to sign in</Link>
      </p>
    </>
  );
}
