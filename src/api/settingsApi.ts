import type { ProgramSettingsDto, UpdateSettingsRequest } from '@mmf/shared';
import { baseApi } from './baseApi';
import { SettingsRoutes } from './routes';

const SETTINGS_TAG = { type: 'ProgramSettings' as const, id: 'CURRENT' };

/** Program Settings: the single settings row (DHE_CONSOLE_PLAN.md section 8.3). Program and Super Administrators. */
export const settingsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    programSettings: build.query<ProgramSettingsDto, void>({
      query: () => ({ url: SettingsRoutes.settings }),
      providesTags: [SETTINGS_TAG],
    }),

    updateProgramSettings: build.mutation<ProgramSettingsDto, UpdateSettingsRequest>({
      query: (body) => ({ url: SettingsRoutes.settings, method: 'PUT', body }),
      invalidatesTags: [SETTINGS_TAG],
    }),
  }),
});

export const { useProgramSettingsQuery, useUpdateProgramSettingsMutation } = settingsApi;
