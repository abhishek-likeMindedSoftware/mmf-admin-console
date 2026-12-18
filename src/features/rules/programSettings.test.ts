import type { ProgramSettingsDto } from '@mmf/shared';
import {
  formFieldFor,
  programSettingsSchema,
  SETTING_KEYS,
  SETTINGS_SECTIONS,
  settingsFormValues,
  toSettingsValues,
} from './programSettings';

const seeded: ProgramSettingsDto = {
  maxActiveClaims: 1,
  allowChangeSelection: true,
  allowWithdrawal: true,
  allowClaimAfterWithdrawal: true,
  remindersEnabled: true,
  guardianConsentRequiredUnder18: true,
  reminderDaysBeforeDeadline: [30, 14, 3, 0],
  findRecordMaxAttempts: 2,
  identityQuestionsPerSet: 3,
  identityMaxFailedSets: 3,
  inviteExpiryDays: 14,
  deliveryMaxAttempts: 5,
  uploadMaxMegabytes: 10,
  allowedUploadTypes: ['pdf', 'jpg', 'jpeg', 'png'],
  supportPhone: '(617) 555-0100',
  supportEmail: 'directadmissions@example.org',
  assumptionFields: ['supportEmail', 'maxActiveClaims'],
  updatedAt: '2026-12-15T14:00:00Z',
  updatedBy: 'System',
};

const errorsOf = (form: unknown) => {
  const result = programSettingsSchema.safeParse(form);
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0]));
};

describe('program settings form', () => {
  it('lists every setting once, in the plan sections', () => {
    expect(SETTINGS_SECTIONS.map((section) => section.title)).toEqual([
      'Claims',
      'Linking and identity',
      'Guardians',
      'Delivery',
      'Uploads',
      'Support',
    ]);
    expect(new Set(SETTING_KEYS).size).toBe(16);
  });

  it('accepts the seeded settings and sends them back unchanged', () => {
    const form = settingsFormValues(seeded);

    expect(form.reminderDaysBeforeDeadline).toBe('30, 14, 3, 0');
    expect(form.assumptionFields).toEqual(['maxActiveClaims', 'supportEmail']);
    expect(errorsOf(form)).toEqual([]);
    const sent = toSettingsValues(programSettingsSchema.parse(form));
    expect({ ...sent, updatedAt: seeded.updatedAt, updatedBy: seeded.updatedBy }).toEqual({
      ...seeded,
      assumptionFields: ['maxActiveClaims', 'supportEmail'],
    });
  });

  it('sorts reminder days largest first without repeats, as the API saves them', () => {
    const form = { ...settingsFormValues(seeded), reminderDaysBeforeDeadline: '0 7, 30,7' };

    expect(toSettingsValues(programSettingsSchema.parse(form)).reminderDaysBeforeDeadline).toEqual([30, 7, 0]);
  });

  it('checks every value the way the API does', () => {
    const form = {
      ...settingsFormValues(seeded),
      maxActiveClaims: '2',
      findRecordMaxAttempts: '0',
      identityQuestionsPerSet: '1',
      identityMaxFailedSets: '2.5',
      inviteExpiryDays: '',
      deliveryMaxAttempts: '11',
      uploadMaxMegabytes: '26',
      reminderDaysBeforeDeadline: '400',
      allowedUploadTypes: [],
      supportPhone: 'call us',
      supportEmail: 'not-an-email',
    };

    expect(new Set(errorsOf(form))).toEqual(
      new Set([
        'allowedUploadTypes',
        'deliveryMaxAttempts',
        'findRecordMaxAttempts',
        'identityMaxFailedSets',
        'identityQuestionsPerSet',
        'inviteExpiryDays',
        'maxActiveClaims',
        'reminderDaysBeforeDeadline',
        'supportEmail',
        'supportPhone',
        'uploadMaxMegabytes',
      ]),
    );
    expect(errorsOf({ ...settingsFormValues(seeded), reminderDaysBeforeDeadline: ' , ' })).toEqual([
      'reminderDaysBeforeDeadline',
    ]);
    expect(errorsOf({ ...settingsFormValues(seeded), reminderDaysBeforeDeadline: '90 60 45 30 21 14 7 3 0' })).toEqual([
      'reminderDaysBeforeDeadline',
    ]);
  });

  it('places API field errors on their boxes', () => {
    expect(formFieldFor('identityQuestionsPerSet')).toBe('identityQuestionsPerSet');
    expect(formFieldFor('SupportEmail')).toBe('supportEmail');
    expect(formFieldFor('settings')).toBeNull();
  });
});
