import type { AttentionDto } from '@mmf/shared';
import { baseApi } from './baseApi';
import { AttentionRoutes } from './routes';

/** New messages and failed deliveries arrive from outside the console, so the badges ask again this often. */
export const ATTENTION_POLL_SECONDS = 60;

/** The side menu badges and the notification bell. Every console role; the API scopes college users to their college. */
export const attentionApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    attention: build.query<AttentionDto, void>({
      query: () => ({ url: AttentionRoutes.attention }),
      // Whatever a person does here that clears a badge (reply, resolve, review, resend) refreshes it at once.
      providesTags: ['WorkItems', { type: 'Threads', id: 'LIST' }, 'Deliveries', 'DocumentRequests', 'Corrections', 'Claims'],
    }),
  }),
});

export const { useAttentionQuery } = attentionApi;
