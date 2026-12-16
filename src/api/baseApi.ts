import { createApi } from '@reduxjs/toolkit/query/react';
import { createAxiosBaseQuery } from '@mmf/shared';
import { apiClient } from './client';

/**
 * The one RTK Query API. Each feature adds its endpoints with `baseApi.injectEndpoints` in its own file under src/api,
 * so the cache, tags and the auth client are shared and pages never call axios themselves.
 */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: createAxiosBaseQuery(apiClient.http),
  tagTypes: [
    'Me',
    'Personas',
    'Users',
    'Roles',
    'Lookups',
    'ProfileTemplates',
    'ProfileLibrary',
    'ClaimForms',
    'Grid',
    'OfferFiles',
    'WorkItems',
    'Students',
    'Claims',
    'Deliveries',
    'DataSources',
    'Threads',
    'DocumentRequests',
    'Content',
    'DocumentTemplates',
    'ProgramSettings',
    'Overview',
    'Corrections',
    'Offers',
    'SavedReports',
  ],
  endpoints: () => ({}),
});
