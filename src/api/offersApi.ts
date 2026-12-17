import type { ConsoleOfferDetailDto, CreateOfferRequest, ReasonRequest } from '@mmf/shared';
import { baseApi } from './baseApi';
import { OfferRoutes } from './routes';

/** The Offers grid (`DataGrid` resource). */
export const OFFERS_GRID_RESOURCE = 'offers';
const OFFERS_GRID = { type: 'Grid' as const, id: OFFERS_GRID_RESOURCE };
const STUDENTS_GRID = { type: 'Grid' as const, id: 'students' };

/** The console Offers pages (DHE_CONSOLE_PLAN.md section 8.3). The grid itself goes through `DataGrid`. */
export const offersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    consoleOffer: build.query<ConsoleOfferDetailDto, string>({
      query: (id) => ({ url: OfferRoutes.offer(id) }),
      providesTags: ['Offers'],
    }),

    createOffer: build.mutation<ConsoleOfferDetailDto, CreateOfferRequest>({
      query: (body) => ({ url: OfferRoutes.root, method: 'POST', body }),
      invalidatesTags: ['Offers', 'Students', OFFERS_GRID, STUDENTS_GRID],
    }),

    deleteOffer: build.mutation<null, { id: string; body: ReasonRequest }>({
      query: ({ id, body }) => ({ url: OfferRoutes.offer(id), method: 'DELETE', body }),
      invalidatesTags: ['Offers', 'Students', OFFERS_GRID, STUDENTS_GRID],
    }),

    withdrawOffer: build.mutation<ConsoleOfferDetailDto, { id: string; body: ReasonRequest }>({
      query: ({ id, body }) => ({ url: OfferRoutes.withdraw(id), method: 'POST', body }),
      invalidatesTags: ['Offers', 'Students', OFFERS_GRID],
    }),
  }),
});

export const { useConsoleOfferQuery, useCreateOfferMutation, useDeleteOfferMutation, useWithdrawOfferMutation } = offersApi;
