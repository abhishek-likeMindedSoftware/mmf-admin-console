import type { GridResult, HighSchoolDto, ProgramRefDto, SaveReferenceRequest } from '@mmf/shared';
import type { ReferenceSet, RuleSet } from '@/app/paths';
import { baseApi } from './baseApi';

/** A set on the reference data engine: the Reference Data sets and the Rules sets. */
export type ReferenceApiSet = ReferenceSet | RuleSet;

/** The grid of a set (`DataGrid` resource). */
export const referenceResource = (set: ReferenceApiSet) => `reference/${set}`;

/** The most rows a pick list asks for (the API's grid page limit). */
const PICK_LIST_SIZE = 200;

type Saved = { id: string };

/** Sets whose grids show values from another set. */
const LINKED_GRIDS: Partial<Record<ReferenceApiSet, ReferenceApiSet[]>> = {
  'lookup-categories': ['lookups'],
  lookups: ['lookup-categories'],
};

/** The fields a pick list reads from a coded set. */
export interface PickListRow {
  id: string;
  code: string;
  name: string;
  /** Sets with an Active switch (lookup categories). */
  isActive?: boolean;
}

/** Reference Data (DHE_CONSOLE_PLAN.md section 8.3): add and change; the grids use `DataGrid`. */
export const referenceApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Every row of a small coded set, for a pick list (interest areas, lookup categories). */
    referencePickList: build.query<GridResult<PickListRow>, ReferenceSet>({
      query: (set) => ({ url: `/console/${referenceResource(set)}`, params: { pageSize: PICK_LIST_SIZE } }),
      providesTags: (_result, _error, set) => [{ type: 'Grid', id: referenceResource(set) }],
    }),

    /** Every row of a small set, for checks across rows in a form (the identity question pool). */
    referenceRows: build.query<GridResult<{ id: string }>, ReferenceApiSet>({
      query: (set) => ({ url: `/console/${referenceResource(set)}`, params: { pageSize: PICK_LIST_SIZE } }),
      providesTags: (_result, _error, set) => [{ type: 'Grid', id: referenceResource(set) }],
    }),

    /** The active high schools by name, for Add Student. A pick list holds at most one grid page. */
    highSchools: build.query<HighSchoolDto[], void>({
      query: () => ({ url: `/console/${referenceResource('high-schools')}`, params: { pageSize: PICK_LIST_SIZE, sort: 'name:asc' } }),
      transformResponse: (result: GridResult<HighSchoolDto>) => result.items.filter((school) => school.isActive),
      providesTags: [{ type: 'Grid', id: referenceResource('high-schools') }],
    }),

    /** The active direct admission programs of one college, for Add Offer. */
    institutionPrograms: build.query<ProgramRefDto[], string>({
      query: (institutionCode) => ({
        url: `/console/${referenceResource('programs')}`,
        params: { pageSize: PICK_LIST_SIZE, sort: 'name:asc', filter: `institutionCode:eq:${institutionCode}` },
      }),
      transformResponse: (result: GridResult<ProgramRefDto>) =>
        result.items.filter((program) => program.isActive && program.directAdmissionEligible),
      providesTags: [{ type: 'Grid', id: referenceResource('programs') }],
    }),

    saveReference: build.mutation<Saved, { set: ReferenceApiSet; id: string | null; body: SaveReferenceRequest<object> }>({
      query: ({ set, id, body }) => ({
        url: id ? `/console/${referenceResource(set)}/${encodeURIComponent(id)}` : `/console/${referenceResource(set)}`,
        method: id ? 'PUT' : 'POST',
        body,
      }),
      // Institutions, terms, lookup categories and values also feed the console pick lists; a lookup category's name shows
      // in the Lookups grid and its value count comes from Lookups, so each refreshes the other.
      invalidatesTags: (_result, _error, { set }) => [
        { type: 'Grid', id: referenceResource(set) },
        ...(LINKED_GRIDS[set] ?? []).map((linked) => ({ type: 'Grid' as const, id: referenceResource(linked) })),
        'Lookups',
      ],
    }),
  }),
});

export const {
  useHighSchoolsQuery,
  useInstitutionProgramsQuery,
  useReferencePickListQuery,
  useReferenceRowsQuery,
  useSaveReferenceMutation,
} = referenceApi;
