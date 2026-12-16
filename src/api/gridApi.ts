import type { ColumnValueDto, GridResult } from '@mmf/shared';
import { baseApi } from './baseApi';
import { fetchFile, saveFile } from './fileDownload';

/**
 * The grid endpoints every grid resource has (plan 8.1): `GET /console/{resource}`, `/values` and `/export`. The query
 * is the grid query string, so the cache key is the exact request.
 */
export interface GridRequest {
  resource: string;
  query: string;
}

const gridUrl = (resource: string, suffix = '') => `/console/${resource}${suffix}`;

export const gridApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    gridPage: build.query<GridResult<unknown>, GridRequest>({
      query: ({ resource, query }) => ({ url: `${gridUrl(resource)}?${query}` }),
      providesTags: (_result, _error, { resource }) => [{ type: 'Grid', id: resource }],
    }),
    gridValues: build.query<ColumnValueDto[], GridRequest>({
      query: ({ resource, query }) => ({ url: `${gridUrl(resource, '/values')}?${query}` }),
      providesTags: (_result, _error, { resource }) => [{ type: 'Grid', id: resource }],
    }),
  }),
});

export const { useGridPageQuery, useGridValuesQuery } = gridApi;

/**
 * Downloads a grid export (CSV or Excel) and saves it with the server's file name. A file is not cache data, so it
 * goes through the client directly rather than into the store.
 */
export async function downloadGridExport(resource: string, query: string, fallbackName: string): Promise<void> {
  saveFile(await fetchFile(`${gridUrl(resource, '/export')}?${query}`, fallbackName));
}
