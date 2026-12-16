import type { DataSourceDetailDto, DataSourceRowDto, DataSourceRunDto, UpdateMappingsRequest } from '@mmf/shared';
import { baseApi } from './baseApi';
import { DELIVERIES_GRID_RESOURCE } from './deliveriesApi';
import { DataSourceRoutes } from './routes';
import { WORK_ITEMS_GRID_RESOURCE } from './workQueueApi';

const LIST = 'LIST';

export const dataSourcesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    dataSources: build.query<DataSourceRowDto[], void>({
      query: () => ({ url: DataSourceRoutes.list }),
      providesTags: [{ type: 'DataSources', id: LIST }],
    }),

    dataSource: build.query<DataSourceDetailDto, string>({
      query: (id) => ({ url: DataSourceRoutes.dataSource(id) }),
      providesTags: (_result, _error, id) => [{ type: 'DataSources', id }],
    }),

    /**
     * Runs the source now and returns the finished run. The delivery source sends records, so the delivery, claim and work
     * queue lists are refreshed as well.
     */
    runDataSource: build.mutation<DataSourceRunDto, string>({
      query: (id) => ({ url: DataSourceRoutes.run(id), method: 'POST' }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'DataSources', id },
        { type: 'DataSources', id: LIST },
        { type: 'Grid', id: DELIVERIES_GRID_RESOURCE },
        { type: 'Grid', id: WORK_ITEMS_GRID_RESOURCE },
        'Deliveries',
        'Claims',
      ],
    }),

    /** Replaces the source's mappings with this list, in its order (Program Administrators, with a reason). */
    updateMappings: build.mutation<DataSourceDetailDto, UpdateMappingsRequest & { id: string }>({
      query: ({ id, ...body }) => ({ url: DataSourceRoutes.mappings(id), method: 'PUT', body }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'DataSources', id }],
    }),
  }),
});

export const { useDataSourcesQuery, useDataSourceQuery, useRunDataSourceMutation, useUpdateMappingsMutation } = dataSourcesApi;
