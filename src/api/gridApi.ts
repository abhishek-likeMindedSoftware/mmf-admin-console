import type { ColumnValueDto, GridResult } from '@mmf/shared';
import { baseApi } from './baseApi';
import { apiClient } from './client';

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

const FILE_NAME = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i;

/**
 * Downloads a grid export (CSV or Excel) and saves it with the server's file name. A file is not cache data, so it
 * goes through the client directly rather than into the store.
 */
export async function downloadGridExport(resource: string, query: string, fallbackName: string): Promise<void> {
  const response = await apiClient.http.get<Blob>(`${gridUrl(resource, '/export')}?${query}`, { responseType: 'blob' });
  const disposition = String(response.headers['content-disposition'] ?? '');
  const name = decodeURIComponent(FILE_NAME.exec(disposition)?.[1] ?? fallbackName);
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
