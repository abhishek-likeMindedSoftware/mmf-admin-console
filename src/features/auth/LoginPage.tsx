import { zodResolver } from '@hookform/resolvers/zod';
import { FormAlert, PasswordField, SubmitButton, TextField, useErrorMessage } from '@mmf/shared';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { useSignInMutation } from '@/api/authApi';
import { consoleErrorMessages } from '@/api/errorMessages';
import { useAppSelector } from '@/app/hooks';
import { paths } from '@/app/paths';
import { selectSession } from '@/auth/sessionSlice';
import { AuthHeading } from './AuthHeading';
import { PersonaButtons } from './PersonaButtons';
import { EMAIL_MAX, type LoginForm, loginSchema, PASSWORD_MAX } from './schemas';

/**
 * `/login`. On success the PublicOnly guard returns the user to the page they wanted, or to account setup. There is no
 * sign-up: a Program Administrator creates console accounts (MASTER_PLAN.md section 5.1).
 */
export function LoginPage() {
  const { endedBecause } = useAppSelector(selectSession);
  const [signIn, { error, isLoading }] = useSignInMutation();
  const messageFor = useErrorMessage();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema), defaultValues: { userNameOrEmail: '', password: '' } });

  const onSubmit = handleSubmit(async (values) => {
    await signIn(values)
      .unwrap()
      .catch(() => undefined);
  });

  const notice = error
    ? messageFor(error)
    : endedBecause === 'expired'
      ? consoleErrorMessages.AUTH_SESSION_ENDED
      : undefined;

  return (
    <>
      <AuthHeading title="Sign in" lead="Use the email or username and the password for your console account." />
      <FormAlert message={notice} tone={error ? 'danger' : 'info'} />
      <form noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Email or username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={EMAIL_MAX}
          error={errors.userNameOrEmail?.message}
          {...register('userNameOrEmail')}
        />
        <PasswordField
          label="Password"
          autoComplete="current-password"
          maxLength={PASSWORD_MAX}
          error={errors.password?.message}
          {...register('password')}
        />
        <p className="text-end mb-3">
          <Link to={paths.forgotPassword}>Forgot password?</Link>
        </p>
        <SubmitButton pending={isLoading} pendingLabel="Signing in">
          Sign in
        </SubmitButton>
      </form>
      <p className="small text-secondary text-center mt-3 mb-0">
        Need an account? Ask your DHE program administrator to add you.
      </p>
      <PersonaButtons />
    </>
  );
}
