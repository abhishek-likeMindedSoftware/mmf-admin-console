import type { OverviewDto } from '@mmf/shared';
import { baseApi } from './baseApi';
import { OverviewRoutes } from './routes';

/** Figures older than this are fetched again when the Overview opens (`refetchOnMountOrArgChange`). */
export const OVERVIEW_MAX_AGE_SECONDS = 60;

/** The console home page (DHE_CONSOLE_PLAN.md section 8.3). Every console role; the API scopes college users to their college. */
export const overviewApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** `term` is a term code; undefined asks for the current term. */
    overview: build.query<OverviewDto, string | undefined>({
      query: (term) => ({ url: OverviewRoutes.overview, params: term ? { term } : undefined }),
      // Work queue, claim and student changes move the figures, so their mutations refresh the Overview too.
      providesTags: ['Overview', 'WorkItems', 'Claims', 'Students'],
    }),
  }),
});

export const { useOverviewQuery } = overviewApi;
