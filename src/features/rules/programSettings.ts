import type { ProgramSettingKey, ProgramSettingsDto, ProgramSettingsValues } from '@mmf/shared';
import { z } from 'zod';

/**
 * The API's ProgramSettingLimits (Backend/MyMassFuture.Shared/DTOs/Reference/ProgramSettingsDtos.cs). The form checks the
 * same ranges so most mistakes show before the reason panel opens; the API checks them again.
 */
export const SETTING_LIMITS = {
  // One active claim: the database enforces it as well, so the box is fixed at 1 until that index changes.
  maxActiveClaims: { min: 1, max: 1 },
  findRecordMaxAttempts: { min: 1, max: 10 },
  identityQuestionsPerSet: { min: 2, max: 6 },
  identityMaxFailedSets: { min: 1, max: 10 },
  inviteExpiryDays: { min: 1, max: 365 },
  deliveryMaxAttempts: { min: 1, max: 10 },
  uploadMaxMegabytes: { min: 1, max: 25 },
} as const satisfies Partial<Record<ProgramSettingKey, { min: number; max: number }>>;

export const REMINDER_DAY_MAX = 365;
export const REMINDER_DAYS_MAX_COUNT = 8;
export const SUPPORT_PHONE_MAX = 20;
export const SUPPORT_EMAIL_MAX = 150;
/** Like the API's SupportPhonePattern: also allows "(617) 555-0100". */
export const SUPPORT_PHONE_PATTERN = /^\+?[0-9(][0-9 ().-]{5,18}[0-9]$/;
/** The file types the upload check recognizes by signature (ProgramSettingLimits.SupportedUploadTypes), in the API's order. */
export const SUPPORTED_UPLOAD_TYPES = ['pdf', 'jpg', 'jpeg', 'png', 'heic', 'tif', 'tiff', 'docx'] as const;

/** The label of each setting, used by its box and by the working assumptions list. */
export const SETTING_LABELS: Record<ProgramSettingKey, string> = {
  maxActiveClaims: 'Active claims per student',
  allowChangeSelection: 'Students can change their selection',
  allowWithdrawal: 'Students can withdraw a claim',
  allowClaimAfterWithdrawal: 'Students can claim again after withdrawing',
  remindersEnabled: 'Send deadline reminders',
  reminderDaysBeforeDeadline: 'Reminder days before a deadline',
  findRecordMaxAttempts: 'Record searches before the help path',
  identityQuestionsPerSet: 'Identity questions per set',
  identityMaxFailedSets: 'Failed sets before the record locks',
  guardianConsentRequiredUnder18: 'Guardian consent needed under 18',
  inviteExpiryDays: 'Days an invitation link lasts',
  deliveryMaxAttempts: 'Delivery attempts before a work item',
  uploadMaxMegabytes: 'Largest upload (MB)',
  allowedUploadTypes: 'File types students can upload',
  supportPhone: 'Support phone',
  supportEmail: 'Support email',
};

export interface SettingsSection {
  title: string;
  description: string;
  fields: ProgramSettingKey[];
}

/** The form's sections, in the plan's order (DHE_CONSOLE_PLAN.md section 11, `/rules/settings`). */
export const SETTINGS_SECTIONS: SettingsSection[] = [
  {
    title: 'Claims',
    description: 'How many spots a student can hold, withdrawing or changing a selection, and deadline reminders.',
    fields: [
      'maxActiveClaims',
      'allowWithdrawal',
      'allowClaimAfterWithdrawal',
      'allowChangeSelection',
      'remindersEnabled',
      'reminderDaysBeforeDeadline',
    ],
  },
  {
    title: 'Linking and identity',
    description: 'Finding a DESE record and answering the identity questions.',
    fields: ['findRecordMaxAttempts', 'identityQuestionsPerSet', 'identityMaxFailedSets'],
  },
  {
    title: 'Guardians',
    description: 'Consent for students under 18 and guardian invitations.',
    fields: ['guardianConsentRequiredUnder18', 'inviteExpiryDays'],
  },
  {
    title: 'Delivery',
    description: 'Sending claims to colleges.',
    fields: ['deliveryMaxAttempts'],
  },
  {
    title: 'Uploads',
    description: 'Documents students and guardians upload.',
    fields: ['uploadMaxMegabytes', 'allowedUploadTypes'],
  },
  {
    title: 'Support',
    description: 'Shown on the portal Help page.',
    fields: ['supportPhone', 'supportEmail'],
  },
];

/** Every setting in page order: the options of the working assumptions list. */
export const SETTING_KEYS: ProgramSettingKey[] = SETTINGS_SECTIONS.flatMap((section) => section.fields);

const rangeMessage = (min: number, max: number) =>
  min === max ? `This must be ${String(min)}.` : `Enter a whole number from ${String(min)} to ${String(max)}.`;

/** A whole number typed into a box, within the API's range. */
const wholeNumber = ({ min, max }: { min: number; max: number }) =>
  z
    .string()
    .trim()
    .refine((value) => /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max, { error: rangeMessage(min, max) });

/** "30, 14, 3, 0" (commas or spaces) as days. */
export const parseReminderDays = (text: string): string[] => text.split(/[\s,]+/).filter((part) => part !== '');

export const programSettingsSchema = z.object({
  maxActiveClaims: wholeNumber(SETTING_LIMITS.maxActiveClaims),
  allowChangeSelection: z.boolean(),
  allowWithdrawal: z.boolean(),
  allowClaimAfterWithdrawal: z.boolean(),
  remindersEnabled: z.boolean(),
  reminderDaysBeforeDeadline: z
    .string()
    .superRefine((text, context) => {
      const days = parseReminderDays(text);
      if (days.length === 0) {
        context.addIssue({ code: 'custom', message: 'Enter at least one day, such as 0 for the deadline day.' });
      } else if (days.some((day) => !/^\d+$/.test(day) || Number(day) > REMINDER_DAY_MAX)) {
        context.addIssue({ code: 'custom', message: `Each day must be a whole number from 0 to ${String(REMINDER_DAY_MAX)}.` });
      } else if (new Set(days.map(Number)).size > REMINDER_DAYS_MAX_COUNT) {
        context.addIssue({ code: 'custom', message: `Enter at most ${String(REMINDER_DAYS_MAX_COUNT)} days.` });
      }
    }),
  findRecordMaxAttempts: wholeNumber(SETTING_LIMITS.findRecordMaxAttempts),
  identityQuestionsPerSet: wholeNumber(SETTING_LIMITS.identityQuestionsPerSet),
  identityMaxFailedSets: wholeNumber(SETTING_LIMITS.identityMaxFailedSets),
  guardianConsentRequiredUnder18: z.boolean(),
  inviteExpiryDays: wholeNumber(SETTING_LIMITS.inviteExpiryDays),
  deliveryMaxAttempts: wholeNumber(SETTING_LIMITS.deliveryMaxAttempts),
  uploadMaxMegabytes: wholeNumber(SETTING_LIMITS.uploadMaxMegabytes),
  allowedUploadTypes: z.array(z.enum(SUPPORTED_UPLOAD_TYPES)).min(1, 'Choose at least one file type.'),
  supportPhone: z
    .string()
    .trim()
    .min(1, 'Enter the support phone number.')
    .max(SUPPORT_PHONE_MAX, `Use ${String(SUPPORT_PHONE_MAX)} characters or fewer.`)
    .refine((value) => SUPPORT_PHONE_PATTERN.test(value), 'Enter a phone number like (617) 555-0100.'),
  supportEmail: z
    .string()
    .trim()
    .min(1, 'Enter the support email address.')
    .max(SUPPORT_EMAIL_MAX, `Use ${String(SUPPORT_EMAIL_MAX)} characters or fewer.`)
    .refine((value) => z.email().safeParse(value).success, 'Enter an email like name@example.org.'),
  assumptionFields: z.array(z.enum(SETTING_KEYS as [ProgramSettingKey, ...ProgramSettingKey[]])),
});
export type ProgramSettingsForm = z.infer<typeof programSettingsSchema>;

const isSupportedType = (type: string): type is (typeof SUPPORTED_UPLOAD_TYPES)[number] =>
  (SUPPORTED_UPLOAD_TYPES as readonly string[]).includes(type);

/** The saved settings as the form edits them: numbers as text, lists in the API's order. */
export const settingsFormValues = (settings: ProgramSettingsDto): ProgramSettingsForm => ({
  maxActiveClaims: String(settings.maxActiveClaims),
  allowChangeSelection: settings.allowChangeSelection,
  allowWithdrawal: settings.allowWithdrawal,
  allowClaimAfterWithdrawal: settings.allowClaimAfterWithdrawal,
  remindersEnabled: settings.remindersEnabled,
  reminderDaysBeforeDeadline: settings.reminderDaysBeforeDeadline.join(', '),
  findRecordMaxAttempts: String(settings.findRecordMaxAttempts),
  identityQuestionsPerSet: String(settings.identityQuestionsPerSet),
  identityMaxFailedSets: String(settings.identityMaxFailedSets),
  guardianConsentRequiredUnder18: settings.guardianConsentRequiredUnder18,
  inviteExpiryDays: String(settings.inviteExpiryDays),
  deliveryMaxAttempts: String(settings.deliveryMaxAttempts),
  uploadMaxMegabytes: String(settings.uploadMaxMegabytes),
  allowedUploadTypes: settings.allowedUploadTypes.filter(isSupportedType),
  supportPhone: settings.supportPhone,
  supportEmail: settings.supportEmail,
  assumptionFields: SETTING_KEYS.filter((key) => settings.assumptionFields.includes(key)),
});

/** The checked form as the API's `settings`: reminder days without repeats, largest first (as the API saves them). */
export const toSettingsValues = (form: ProgramSettingsForm): ProgramSettingsValues => ({
  maxActiveClaims: Number(form.maxActiveClaims),
  allowChangeSelection: form.allowChangeSelection,
  allowWithdrawal: form.allowWithdrawal,
  allowClaimAfterWithdrawal: form.allowClaimAfterWithdrawal,
  remindersEnabled: form.remindersEnabled,
  reminderDaysBeforeDeadline: [...new Set(parseReminderDays(form.reminderDaysBeforeDeadline).map(Number))].sort((a, b) => b - a),
  findRecordMaxAttempts: Number(form.findRecordMaxAttempts),
  identityQuestionsPerSet: Number(form.identityQuestionsPerSet),
  identityMaxFailedSets: Number(form.identityMaxFailedSets),
  guardianConsentRequiredUnder18: form.guardianConsentRequiredUnder18,
  inviteExpiryDays: Number(form.inviteExpiryDays),
  deliveryMaxAttempts: Number(form.deliveryMaxAttempts),
  uploadMaxMegabytes: Number(form.uploadMaxMegabytes),
  allowedUploadTypes: [...form.allowedUploadTypes],
  supportPhone: form.supportPhone.trim(),
  supportEmail: form.supportEmail.trim(),
  assumptionFields: [...form.assumptionFields],
});

const FORM_KEYS = new Set<string>([...SETTING_KEYS, 'assumptionFields']);

/** A VALIDATION_FAILED key from the API (`maxActiveClaims`) as a form field, or null when the form has no such box. */
export const formFieldFor = (key: string): keyof ProgramSettingsForm | null => {
  const name = key.charAt(0).toLowerCase() + key.slice(1);
  return FORM_KEYS.has(name) ? (name as keyof ProgramSettingsForm) : null;
};
