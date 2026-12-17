import type { AuditEntryDto, InstitutionDetailDto, Paged } from '@mmf/shared';
import { baseApi } from './baseApi';
import { referenceResource } from './referenceApi';
import { InstitutionRoutes } from './routes';

/** The grid tabs of the Institution detail page (`DataGrid` resources). */
export const institutionGridResource = (id: string, tab: 'programs' | 'offers' | 'claims') =>
  `institutions/${encodeURIComponent(id)}/${tab}`;

/**
 * The reference sets the header reads from: saving the college, one of its programs or its channel refreshes it (the
 * save invalidates the set's grid tag).
 */
const DETAIL_TAGS = (['institutions', 'programs', 'channels'] as const).map((set) => ({ type: 'Grid' as const, id: referenceResource(set) }));

/** The Institution detail page (DHE_CONSOLE_PLAN.md section 8.3 "Institution detail"). */
export const institutionsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    institutionDetail: build.query<InstitutionDetailDto, string>({
      query: (id) => ({ url: InstitutionRoutes.institution(id) }),
      providesTags: DETAIL_TAGS,
    }),

    institutionHistory: build.query<Paged<AuditEntryDto>, { id: string; page: number }>({
      query: ({ id, page }) => ({ url: InstitutionRoutes.tab(id, 'history'), params: { page } }),
      providesTags: DETAIL_TAGS,
    }),
  }),
});

export const { useInstitutionDetailQuery, useInstitutionHistoryQuery } = institutionsApi;
