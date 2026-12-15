import type { GridResult, SaveReferenceRequest } from '@mmf/shared';
import type { ReferenceSet } from '@/app/paths';
import { baseApi } from './baseApi';

/** The Reference Data grid of a set (`DataGrid` resource). */
export const referenceResource = (set: ReferenceSet) => `reference/${set}`;

/** The most rows a pick list asks for (the API's grid page limit). */
const PICK_LIST_SIZE = 200;

type Saved = { id: string };

/** The fields a pick list reads from a coded set. */
export interface PickListRow {
  id: string;
  code: string;
  name: string;
}

/** Reference Data (DHE_CONSOLE_PLAN.md section 8.3): add and change; the grids use `DataGrid`. */
export const referenceApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Every row of a small coded set, for a pick list (interest areas). */
    referencePickList: build.query<GridResult<PickListRow>, ReferenceSet>({
      query: (set) => ({ url: `/console/${referenceResource(set)}`, params: { pageSize: PICK_LIST_SIZE } }),
      providesTags: (_result, _error, set) => [{ type: 'Grid', id: referenceResource(set) }],
    }),

    saveReference: build.mutation<Saved, { set: ReferenceSet; id: string | null; body: SaveReferenceRequest<object> }>({
      query: ({ set, id, body }) => ({
        url: id ? `/console/${referenceResource(set)}/${encodeURIComponent(id)}` : `/console/${referenceResource(set)}`,
        method: id ? 'PUT' : 'POST',
        body,
      }),
      // Institutions, terms and lookup values also feed the console pick lists.
      invalidatesTags: (_result, _error, { set }) => [{ type: 'Grid', id: referenceResource(set) }, 'Lookups'],
    }),
  }),
});

export const { useReferencePickListQuery, useSaveReferenceMutation } = referenceApi;
