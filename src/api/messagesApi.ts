import type { ConsoleThreadDto, ConsoleThreadRowDto } from '@mmf/shared';
import { baseApi } from './baseApi';
import { ThreadRoutes } from './routes';

export const messagesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    threads: build.query<ConsoleThreadRowDto[], void>({
      query: () => ({ url: ThreadRoutes.list }),
      providesTags: [{ type: 'Threads', id: 'LIST' }],
    }),

    /** Opening a conversation also marks what the student wrote as read, so the list is refreshed with it. */
    thread: build.query<ConsoleThreadDto, string>({
      query: (id) => ({ url: ThreadRoutes.thread(id) }),
      providesTags: (_result, _error, id) => [{ type: 'Threads', id }],
      // The list's unread counts and the menu badge change once the conversation has been opened.
      async onQueryStarted(_id, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(baseApi.util.invalidateTags([{ type: 'Threads', id: 'LIST' }]));
        } catch {
          // The request failed, so nothing was marked read and nothing needs refreshing.
        }
      },
    }),

    reply: build.mutation<ConsoleThreadDto, { id: string; body: string }>({
      query: ({ id, body }) => ({ url: ThreadRoutes.reply(id), method: 'POST', body: { body } }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Threads', id }, { type: 'Threads', id: 'LIST' }],
    }),

    setThreadClosed: build.mutation<ConsoleThreadDto, { id: string; closed: boolean }>({
      query: ({ id, closed }) => ({ url: closed ? ThreadRoutes.close(id) : ThreadRoutes.reopen(id), method: 'POST' }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Threads', id }, { type: 'Threads', id: 'LIST' }],
    }),
  }),
});

export const { useThreadsQuery, useThreadQuery, useReplyMutation, useSetThreadClosedMutation } = messagesApi;
