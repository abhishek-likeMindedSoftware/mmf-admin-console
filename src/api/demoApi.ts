import type { OutboxItemDto, ResetDemoRequest, ResetDemoResultDto } from '@mmf/shared';
import { baseApi } from './baseApi';
import { DemoRoutes } from './routes';

/** The Outbox grid (`DataGrid` resource). */
export const OUTBOX_GRID_RESOURCE = 'outbox';

export const demoApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    outboxItem: build.query<OutboxItemDto, string>({
      query: (id) => ({ url: DemoRoutes.outboxItem(id) }),
    }),

    /** Puts the demo personas back. The page drops the whole cache afterwards: every cached page may be out of date. */
    resetDemo: build.mutation<ResetDemoResultDto, ResetDemoRequest>({
      query: (body) => ({ url: DemoRoutes.reset, method: 'POST', body }),
    }),
  }),
});

export const { useOutboxItemQuery, useResetDemoMutation } = demoApi;
