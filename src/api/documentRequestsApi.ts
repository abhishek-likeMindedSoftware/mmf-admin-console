import type { ConsoleDocumentRequestDetailDto, CreateDocumentRequestRequest } from '@mmf/shared';
import { baseApi } from './baseApi';
import { openStoredFile } from './fileDownload';
import { DocumentRequestRoutes } from './routes';

/** The Document requests grid (`DataGrid` resource). */
export const DOCUMENT_REQUESTS_GRID_RESOURCE = 'document-requests';

/** A change to one request refreshes the grid, the request and Student 360 (its Tasks and documents tab). */
const changed = (id: string) => [
  { type: 'DocumentRequests' as const, id },
  { type: 'Grid' as const, id: DOCUMENT_REQUESTS_GRID_RESOURCE },
  'Students' as const,
];

export const documentRequestsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    documentRequest: build.query<ConsoleDocumentRequestDetailDto, string>({
      query: (id) => ({ url: DocumentRequestRoutes.detail(id) }),
      providesTags: (_result, _error, id) => [{ type: 'DocumentRequests', id }],
    }),
    createDocumentRequest: build.mutation<ConsoleDocumentRequestDetailDto, CreateDocumentRequestRequest>({
      query: (body) => ({ url: DocumentRequestRoutes.list, method: 'POST', body }),
      invalidatesTags: (result) => (result ? changed(result.request.id) : []),
    }),
    acceptDocument: build.mutation<ConsoleDocumentRequestDetailDto, string>({
      query: (id) => ({ url: DocumentRequestRoutes.accept(id), method: 'POST' }),
      invalidatesTags: (_result, _error, id) => changed(id),
    }),
    returnDocument: build.mutation<ConsoleDocumentRequestDetailDto, { id: string; reason: string }>({
      query: ({ id, reason }) => ({ url: DocumentRequestRoutes.returnIt(id), method: 'POST', body: { reason } }),
      invalidatesTags: (_result, _error, { id }) => changed(id),
    }),
  }),
});

export const { useDocumentRequestQuery, useCreateDocumentRequestMutation, useAcceptDocumentMutation, useReturnDocumentMutation } =
  documentRequestsApi;

/** Shows one uploaded file (PDF or image) in a new tab through its SAS link (the API audits each open). */
export async function downloadStudentDocument(documentId: string, fileName: string): Promise<void> {
  await openStoredFile(DocumentRequestRoutes.documentLink(documentId), DocumentRequestRoutes.document(documentId), fileName, {
    view: true,
  });
}
