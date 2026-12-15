import { z } from 'zod';

// The same limits and rules as the API (Backend AuthFieldLimits and AccountRules).
export const EMAIL_MAX = 150;
export const PASSWORD_MAX = 128;
export const PASSWORD_MIN = 10;
export const NAME_MAX = 60;
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 50;
export const PHONE_MAX = 20;
export const USERNAME_RULE = 'Use letters, numbers, dots, hyphens or underscores, starting with a letter or number.';
export const USERNAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
export const PHONE_PATTERN = /^\+?[0-9][0-9 ().-]{5,18}[0-9]$/;

export const PASSWORD_RULE = 'At least 10 characters, with a letter and a number.';
export const HAS_LETTER = /[A-Za-z]/;
export const HAS_DIGIT = /\d/;

const email = z
  .string()
  .trim()
  .min(1, 'Enter your email.')
  .max(EMAIL_MAX, `Use ${EMAIL_MAX} characters or fewer.`)
  .pipe(z.email('Enter an email like name@example.org.'));

const newPassword = z
  .string()
  .min(PASSWORD_MIN, PASSWORD_RULE)
  .max(PASSWORD_MAX, `Use ${PASSWORD_MAX} characters or fewer.`)
  .regex(HAS_LETTER, PASSWORD_RULE)
  .regex(HAS_DIGIT, PASSWORD_RULE);

const confirmed = (value: { newPassword: string; confirmPassword: string }, ctx: z.RefinementCtx) => {
  if (value.newPassword !== value.confirmPassword) {
    ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: 'The passwords do not match.' });
  }
};

export const loginSchema = z.object({
  userNameOrEmail: z
    .string()
    .trim()
    .min(1, 'Enter your email or username.')
    .max(EMAIL_MAX, `Use ${EMAIL_MAX} characters or fewer.`),
  password: z.string().min(1, 'Enter your password.').max(PASSWORD_MAX),
});

export const forgotPasswordSchema = z.object({ email });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.').max(PASSWORD_MAX),
    newPassword,
    confirmPassword: z.string().min(1, 'Enter the new password again.'),
  })
  .superRefine(confirmed);

export const resetPasswordSchema = z
  .object({ newPassword, confirmPassword: z.string().min(1, 'Enter the new password again.') })
  .superRefine(confirmed);

export type LoginForm = z.infer<typeof loginSchema>;
export type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;
export type ChangePasswordForm = z.infer<typeof changePasswordSchema>;
export type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;
