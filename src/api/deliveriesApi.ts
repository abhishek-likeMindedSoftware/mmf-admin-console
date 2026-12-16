import type { AcknowledgeResultDto, DeliveryDetailDto } from '@mmf/shared';
import { baseApi } from './baseApi';
import { CLAIMS_GRID_RESOURCE } from './claimsApi';
import { DeliveryRoutes } from './routes';
import { WORK_ITEMS_GRID_RESOURCE } from './workQueueApi';

/** The Deliveries grid (`DataGrid` resource). */
export const DELIVERIES_GRID_RESOURCE = 'deliveries';

export const deliveriesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    delivery: build.query<DeliveryDetailDto, string>({
      query: (id) => ({ url: DeliveryRoutes.delivery(id) }),
      providesTags: (_result, _error, id) => [{ type: 'Deliveries', id }],
    }),

    /** Sends the same payload again as a new attempt (Program Administrators and Operations Analysts, with a reason). */
    resendDelivery: build.mutation<DeliveryDetailDto, { id: string; reason: string }>({
      query: ({ id, reason }) => ({ url: DeliveryRoutes.resend(id), method: 'POST', body: { reason } }),
      invalidatesTags: (result, _error, { id }) => [
        { type: 'Deliveries', id },
        { type: 'Grid', id: DELIVERIES_GRID_RESOURCE },
        { type: 'Grid', id: CLAIMS_GRID_RESOURCE },
        { type: 'Grid', id: WORK_ITEMS_GRID_RESOURCE },
        ...(result ? [{ type: 'Claims' as const, id: result.claimNumber }] : []),
      ],
    }),

    /** The college confirms it received these records; rows that cannot be acknowledged come back in `skipped`. */
    acknowledgeDeliveries: build.mutation<AcknowledgeResultDto, string[]>({
      query: (ids) => ({ url: DeliveryRoutes.acknowledge, method: 'POST', body: { ids } }),
      invalidatesTags: (_result, _error, ids) => [
        ...ids.map((id) => ({ type: 'Deliveries' as const, id })),
        { type: 'Grid', id: DELIVERIES_GRID_RESOURCE },
        { type: 'Grid', id: CLAIMS_GRID_RESOURCE },
        'Claims',
      ],
    }),
  }),
});

export const { useDeliveryQuery, useResendDeliveryMutation, useAcknowledgeDeliveriesMutation } = deliveriesApi;
