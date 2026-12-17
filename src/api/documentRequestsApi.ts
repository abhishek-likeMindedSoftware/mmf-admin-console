import type { ConsoleDocumentRequestDetailDto, CreateDocumentRequestRequest, DocumentRequestStudentDto } from '@mmf/shared';
import { baseApi } from './baseApi';
import { downloadStoredFile, getStoredFileViewUrl } from './fileDownload';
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
    /** The students a request can go to: a college's claimed students, every student for DHE staff. `search` narrows the 50 shown. */
    documentRequestStudents: build.query<DocumentRequestStudentDto[], string>({
      query: (search) => ({ url: DocumentRequestRoutes.students, params: search ? { search } : undefined }),
      // A new claim or a changed student can change who is listed.
      providesTags: ['Claims', 'Students'],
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

export const {
  useDocumentRequestQuery,
  useDocumentRequestStudentsQuery,
  useCreateDocumentRequestMutation,
  useAcceptDocumentMutation,
  useReturnDocumentMutation,
} = documentRequestsApi;

/** The short-lived link to show one student file in a frame (the API audits each open). */
export const viewStudentDocument = (documentId: string, fileName: string) =>
  getStoredFileViewUrl(DocumentRequestRoutes.documentLink(documentId), DocumentRequestRoutes.document(documentId), fileName);

/** Saves one student file through a SAS link asked for as an attachment (audited). */
export const downloadStudentDocument = (documentId: string, fileName: string) =>
  downloadStoredFile(DocumentRequestRoutes.documentLink(documentId), DocumentRequestRoutes.document(documentId), fileName);
