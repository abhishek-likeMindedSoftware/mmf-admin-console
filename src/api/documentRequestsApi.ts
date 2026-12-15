import type { ConsoleDocumentRequestDto, CreateDocumentRequestRequest } from '@mmf/shared';
import { baseApi } from './baseApi';
import { DocumentRequestRoutes } from './routes';

const LIST = [{ type: 'DocumentRequests' as const, id: 'LIST' }];

export const documentRequestsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    documentRequests: build.query<ConsoleDocumentRequestDto[], void>({
      query: () => ({ url: DocumentRequestRoutes.list }),
      providesTags: LIST,
    }),
    createDocumentRequest: build.mutation<ConsoleDocumentRequestDto, CreateDocumentRequestRequest>({
      query: (body) => ({ url: DocumentRequestRoutes.list, method: 'POST', body }),
      invalidatesTags: LIST,
    }),
    acceptDocument: build.mutation<ConsoleDocumentRequestDto, string>({
      query: (id) => ({ url: DocumentRequestRoutes.accept(id), method: 'POST' }),
      invalidatesTags: LIST,
    }),
    returnDocument: build.mutation<ConsoleDocumentRequestDto, { id: string; reason: string }>({
      query: ({ id, reason }) => ({ url: DocumentRequestRoutes.returnIt(id), method: 'POST', body: { reason } }),
      invalidatesTags: LIST,
    }),
  }),
});

export const { useDocumentRequestsQuery, useCreateDocumentRequestMutation, useAcceptDocumentMutation, useReturnDocumentMutation } = documentRequestsApi;
