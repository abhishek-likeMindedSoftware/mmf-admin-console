import { reasonSchema as reason } from '@mmf/shared';
import { z } from 'zod';
import {
  EMAIL_MAX,
  HAS_DIGIT,
  HAS_LETTER,
  NAME_MAX,
  PASSWORD_MAX,
  PASSWORD_MIN,
  PHONE_MAX,
  PHONE_PATTERN,
  USERNAME_MAX,
  USERNAME_MIN,
  USERNAME_PATTERN,
  USERNAME_RULE,
} from '@/features/auth/schemas';

// The same limits as the API (the user and role validators).
export const ROLE_NAME_MAX = 60;
export const DESCRIPTION_MAX = 300;

export const USER_PASSWORD_RULE = 'At least 10 characters, with a letter and a number, and not the email or username.';

const name = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Enter the ${label}.`)
    .max(NAME_MAX, `Use ${NAME_MAX} characters or fewer.`);

/**
 * Add and edit share one form. The password fields count only when adding (`isNew`): an existing user's password is
 * changed by Reset password or by the user, never here.
 */
export function userSchema(isNew: boolean) {
  return z
    .object({
      firstName: name('first name'),
      lastName: name('last name'),
      userName: z
        .string()
        .trim()
        .min(USERNAME_MIN, `Use at least ${USERNAME_MIN} characters.`)
        .max(USERNAME_MAX, `Use ${USERNAME_MAX} characters or fewer.`)
        .regex(USERNAME_PATTERN, USERNAME_RULE),
      email: z
        .string()
        .trim()
        .min(1, 'Enter the email.')
        .max(EMAIL_MAX, `Use ${EMAIL_MAX} characters or fewer.`)
        .pipe(z.email('Enter an email like name@example.org.')),
      phoneNumber: z
        .string()
        .trim()
        .max(PHONE_MAX, `Use ${PHONE_MAX} characters or fewer.`)
        .refine((value) => value === '' || PHONE_PATTERN.test(value), 'Enter a phone number like 617-555-0100.'),
      password: z.string().max(PASSWORD_MAX, `Use ${PASSWORD_MAX} characters or fewer.`),
      confirmPassword: z.string(),
      mustChangePassword: z.boolean(),
      roles: z.array(z.string()).min(1, 'Choose at least one role.'),
      institutionCode: z.string(),
      isActive: z.boolean(),
      reason,
    })
    .superRefine((value, ctx) => {
      if (!isNew) return;
      const { password } = value;
      const sameAs = (other: string) => password.trim().toLowerCase() === other.trim().toLowerCase();
      if (
        password.length < PASSWORD_MIN ||
        !HAS_LETTER.test(password) ||
        !HAS_DIGIT.test(password) ||
        sameAs(value.email) ||
        sameAs(value.userName)
      ) {
        ctx.addIssue({ code: 'custom', path: ['password'], message: USER_PASSWORD_RULE });
      }
      if (password !== value.confirmPassword) {
        ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: 'The passwords do not match.' });
      }
    });
}

export const roleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter the role name.')
    .max(ROLE_NAME_MAX, `Use ${ROLE_NAME_MAX} characters or fewer.`),
  description: z.string().trim().max(DESCRIPTION_MAX, `Use ${DESCRIPTION_MAX} characters or fewer.`),
  audience: z.enum(['Staff', 'Institution']),
  permissions: z.array(z.string()).min(1, 'Choose at least one permission.'),
  reason,
});

export type UserForm = z.infer<ReturnType<typeof userSchema>>;
export type RoleForm = z.infer<typeof roleSchema>;
