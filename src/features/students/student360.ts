import {
  type StudentContactDto,
  type UpdateStudentContactRequest,
  type WithdrawOnBehalfRequest,
  reasonSchema,
} from '@mmf/shared';
import { z } from 'zod';
import type { StudentTab } from '@/app/paths';
import { EMAIL_MAX, PHONE_MAX, PHONE_PATTERN } from '@/features/auth/schemas';

/** The column limits the API checks (StudentContactLimits). */
export const PREFERRED_NAME_MAX = 60;

/** The Student 360 tabs in the plan's order (DHE_CONSOLE_PLAN.md section 11, C4). */
export const STUDENT_TABS: { value: StudentTab; label: string }[] = [
  { value: 'profile', label: 'Profile' },
  { value: 'offers', label: 'Offers' },
  { value: 'claims', label: 'Claims' },
  { value: 'linking', label: 'Linking' },
  { value: 'guardians', label: 'Guardians' },
  { value: 'tasks', label: 'Tasks' },
  { value: 'documents', label: 'Documents' },
  { value: 'messages', label: 'Messages' },
  { value: 'notifications', label: 'Notification Log' },
  { value: 'corrections', label: 'Corrections' },
  { value: 'history', label: 'History' },
];

export const isStudentTab = (value: string | undefined): value is StudentTab =>
  STUDENT_TABS.some((tab) => tab.value === value);

/** The name staff call the student: preferred name (when different) then legal name. */
export function studentHeading(student: { firstName: string; lastName: string; preferredName: string | null }) {
  const legal = `${student.firstName} ${student.lastName}`;
  return student.preferredName && student.preferredName !== student.firstName
    ? `${student.preferredName} ${student.lastName} (${legal})`
    : legal;
}

export const contactSchema = z.object({
  preferredName: z.string().trim().max(PREFERRED_NAME_MAX, `Use ${PREFERRED_NAME_MAX} characters or fewer.`),
  email: z
    .string()
    .trim()
    .max(EMAIL_MAX, `Use ${EMAIL_MAX} characters or fewer.`)
    .refine((value) => value === '' || z.email().safeParse(value).success, 'Enter an email like name@example.org.'),
  mobilePhone: z
    .string()
    .trim()
    .max(PHONE_MAX, `Use ${PHONE_MAX} characters or fewer.`)
    .refine((value) => value === '' || PHONE_PATTERN.test(value), 'Enter a phone number like 617-555-0100.'),
  smsOptIn: z.boolean(),
  preferredLanguage: z.string().min(1, 'Choose a language.'),
  reason: reasonSchema,
});
export type ContactForm = z.infer<typeof contactSchema>;

export const contactFormValues = (contact: StudentContactDto): ContactForm => ({
  preferredName: contact.preferredName ?? '',
  email: contact.email ?? '',
  mobilePhone: contact.mobilePhone ?? '',
  smsOptIn: contact.smsOptIn,
  preferredLanguage: contact.preferredLanguage,
  reason: '',
});

/** Empty text clears the field; text messages need a mobile phone (the API applies the same rule). */
export function toContactRequest(form: ContactForm): UpdateStudentContactRequest {
  const text = (value: string) => (value.trim() === '' ? null : value.trim());
  const mobilePhone = text(form.mobilePhone);
  return {
    preferredName: text(form.preferredName),
    email: text(form.email),
    mobilePhone,
    smsOptIn: form.smsOptIn && mobilePhone !== null,
    preferredLanguage: form.preferredLanguage,
    reason: form.reason.trim(),
  };
}

/** How many pages a paged list has (at least one, so the pager always reads "Page 1 of 1"). */
export const pageCount = (totalCount: number, pageSize: number) => Math.max(1, Math.ceil(totalCount / Math.max(pageSize, 1)));

/** The lookup list the withdraw reasons come from (the same list the student chooses from in the portal). */
export const WITHDRAW_REASON_CATEGORY = 'WithdrawReason';

/** The longest withdraw reason code the API stores (Claim.WithdrawReasonCode). */
export const WITHDRAW_REASON_CODE_MAX = 40;

const withdrawReasonMessage = 'Choose a withdraw reason.';

/** Withdraw claim, as the API checks it: a withdraw reason code and the audit reason. */
export const withdrawClaimSchema = z.object({
  reasonCode: z.string().trim().min(1, withdrawReasonMessage).max(WITHDRAW_REASON_CODE_MAX, withdrawReasonMessage),
  reason: reasonSchema,
});
export type WithdrawClaimForm = z.infer<typeof withdrawClaimSchema>;

export const toWithdrawRequest = (values: WithdrawClaimForm): WithdrawOnBehalfRequest => ({
  reasonCode: values.reasonCode.trim(),
  reason: values.reason.trim(),
});

/** Where "View as student" opens: the portal's preview page, which keeps the token in memory only. */
export const portalPreviewUrl = (portalUrl: string, token: string) => `${portalUrl}/preview?token=${encodeURIComponent(token)}`;

/**
 * Opens an empty tab during a click (a tab opened after an `await` is blocked as a pop-up) and cuts its link back to
 * the console. The caller sends it on with `tab.location.replace(url)`, or closes it. Null when the browser blocked it.
 */
export function openPendingTab(message: string): Window | null {
  const tab = window.open('', '_blank');
  if (!tab) return null;
  tab.opener = null;
  tab.document.title = message;
  tab.document.body.textContent = message;
  return tab;
}
