// The console contract for Program Settings (DHE_CONSOLE_PLAN.md section 8.2, GET and PUT /console/settings).
import type { IsoDateTime } from './types';

/** The settings a Program Administrator changes: the body of `UpdateSettingsRequest`. */
export interface ProgramSettingsValues {
  maxActiveClaims: number;
  allowChangeSelection: boolean;
  guardianConsentRequiredUnder18: boolean;
  /** Days before a deadline when reminders go out, largest first (the API sorts and removes repeats). */
  reminderDaysBeforeDeadline: number[];
  findRecordMaxAttempts: number;
  identityQuestionsPerSet: number;
  identityMaxFailedSets: number;
  inviteExpiryDays: number;
  deliveryMaxAttempts: number;
  uploadMaxMegabytes: number;
  /** Lower-case extensions without the dot. */
  allowedUploadTypes: string[];
  supportPhone: string;
  supportEmail: string;
  /** The names of the settings above that are still working assumptions (an "Assumption" badge on each). */
  assumptionFields: ProgramSettingKey[];
}

/** A setting's name, as used in `assumptionFields` and in VALIDATION_FAILED field errors. */
export type ProgramSettingKey = Exclude<keyof ProgramSettingsValues, 'assumptionFields'>;

export interface ProgramSettingsDto extends ProgramSettingsValues {
  /** Null before the settings were ever saved (the defaults from the data model are shown). */
  updatedAt: IsoDateTime | null;
  /** "System" for the seed; null before the first save. */
  updatedBy: string | null;
}

export interface UpdateSettingsRequest {
  settings: ProgramSettingsValues;
  reason: string;
}
