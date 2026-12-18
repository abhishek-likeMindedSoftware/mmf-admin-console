// The console contract for Program Settings (DHE_CONSOLE_PLAN.md section 8.2, GET and PUT /console/settings).
import type { IsoDateTime } from './types';

/** The settings a Program Administrator changes: the body of `UpdateSettingsRequest`. */
export interface ProgramSettingsValues {
  maxActiveClaims: number;
  allowChangeSelection: boolean;
  /** Students can withdraw a submitted claim themselves, until the change-selection deadline. */
  allowWithdrawal: boolean;
  /** A student who withdrew (and did not change selection) can claim at another college. */
  allowClaimAfterWithdrawal: boolean;
  /** Deadline reminders on or off. */
  remindersEnabled: boolean;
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

/** `GET /console/settings/reminders`: where the deadline reminders stand today, with the current term's claim dates. */
export interface ReminderStatusDto {
  enabled: boolean;
  /** Largest first. */
  reminderDays: number[];
  termName: string | null;
  opensAt: IsoDateTime | null;
  deadlineAt: IsoDateTime | null;
  /** The last moment a student can withdraw or change a claim. */
  withdrawDeadlineAt: IsoDateTime | null;
  /** Whole days to the deadline day (Eastern Time); null when there is no term or the claim window is closed. */
  daysLeft: number | null;
  dueToday: boolean;
  /** Students who would get today's reminder if it were sent now. */
  pendingCount: number;
  lastSentAt: IsoDateTime | null;
}

/** `POST /console/settings/reminders/send`. */
export interface ReminderRunDto {
  sent: number;
  /** Students still waiting for today's reminder (one run sends one batch). */
  remaining: number;
}

export interface UpdateSettingsRequest {
  settings: ProgramSettingsValues;
  reason: string;
}
