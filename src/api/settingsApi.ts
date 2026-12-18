import type { ProgramSettingsDto, ReminderRunDto, ReminderStatusDto, UpdateSettingsRequest } from '@mmf/shared';
import { baseApi } from './baseApi';
import { SettingsRoutes } from './routes';

const SETTINGS_TAG = { type: 'ProgramSettings' as const, id: 'CURRENT' };
/** The reminder status shows the saved reminder days and switch, so a save or a send refreshes it. */
const REMINDERS_TAG = { type: 'ProgramSettings' as const, id: 'REMINDERS' };

/** Program Settings: the single settings row (DHE_CONSOLE_PLAN.md section 8.3). Program and Super Administrators. */
export const settingsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    programSettings: build.query<ProgramSettingsDto, void>({
      query: () => ({ url: SettingsRoutes.settings }),
      providesTags: [SETTINGS_TAG],
    }),

    updateProgramSettings: build.mutation<ProgramSettingsDto, UpdateSettingsRequest>({
      query: (body) => ({ url: SettingsRoutes.settings, method: 'PUT', body }),
      invalidatesTags: [SETTINGS_TAG, REMINDERS_TAG],
    }),

    /** The claim dates of the current term and the state of today's deadline reminder. */
    reminderStatus: build.query<ReminderStatusDto, void>({
      query: () => ({ url: SettingsRoutes.reminders }),
      providesTags: [REMINDERS_TAG],
    }),

    /** Sends today's reminder to the students who have not claimed and do not have it yet. */
    sendReminders: build.mutation<ReminderRunDto, void>({
      query: () => ({ url: SettingsRoutes.sendReminders, method: 'POST' }),
      invalidatesTags: [REMINDERS_TAG],
    }),
  }),
});

export const { useProgramSettingsQuery, useUpdateProgramSettingsMutation, useReminderStatusQuery, useSendRemindersMutation } = settingsApi;
