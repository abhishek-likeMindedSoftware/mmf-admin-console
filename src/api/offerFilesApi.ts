import {
  type ApiResponse,
  type AuditEntryDto,
  type FixRecordRequest,
  type OfferFileDetailDto,
  type OfferFileRecordDto,
  type OfferFileRowDto,
  type PublishPreviewDto,
  toThrowableApiError,
} from '@mmf/shared';
import { baseApi } from './baseApi';
import { apiClient } from './client';
import { OfferFileRoutes } from './routes';

/** The Offer Files grid (`DataGrid` resource). */
export const OFFER_FILES_GRID_RESOURCE = 'offer-files';
/** The Rows and Errors tabs: the same resource, filtered for Errors. */
export const offerFileRecordsResource = (id: string) => `offer-files/${encodeURIComponent(id)}/records`;
/** The Offers tab. */
export const offerFileOffersResource = (id: string) => `offer-files/${encodeURIComponent(id)}/offers`;

const fileGrids = (id: string) => [
  { type: 'Grid' as const, id: OFFER_FILES_GRID_RESOURCE },
  { type: 'Grid' as const, id: offerFileRecordsResource(id) },
  { type: 'Grid' as const, id: offerFileOffersResource(id) },
];

/** Offer files: the file, its actions, the publish preview, history and row fixes (DHE_CONSOLE_PLAN.md section 8.3). */
export const offerFilesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    offerFile: build.query<OfferFileDetailDto, string>({
      query: (id) => ({ url: OfferFileRoutes.file(id) }),
      providesTags: (_result, _error, id) => [{ type: 'OfferFiles', id }],
    }),

    offerFileHistory: build.query<AuditEntryDto[], string>({
      query: (id) => ({ url: OfferFileRoutes.fileAction(id, 'history') }),
      providesTags: (_result, _error, id) => [{ type: 'OfferFiles', id }],
    }),

    /** Read fresh every time the publish panel opens: it reflects the live offers at that moment. */
    offerFilePublishPreview: build.query<PublishPreviewDto, string>({
      query: (id) => ({ url: OfferFileRoutes.fileAction(id, 'publish-preview') }),
      providesTags: (_result, _error, id) => [{ type: 'OfferFiles', id }],
      keepUnusedDataFor: 0,
    }),

    validateOfferFile: build.mutation<OfferFileDetailDto, string>({
      query: (id) => ({ url: OfferFileRoutes.fileAction(id, 'validate'), method: 'POST' }),
      // Each validation is a run of the offer file data source.
      invalidatesTags: (_result, _error, id) => [{ type: 'OfferFiles', id }, ...fileGrids(id), 'DataSources'],
    }),

    reprocessOfferFile: build.mutation<OfferFileDetailDto, string>({
      query: (id) => ({ url: OfferFileRoutes.fileAction(id, 'reprocess'), method: 'POST' }),
      // Each validation is a run of the offer file data source.
      invalidatesTags: (_result, _error, id) => [{ type: 'OfferFiles', id }, ...fileGrids(id), 'DataSources'],
    }),

    publishOfferFile: build.mutation<OfferFileDetailDto, string>({
      query: (id) => ({ url: OfferFileRoutes.fileAction(id, 'publish'), method: 'POST' }),
      // Publishing changes offers, other file versions and may open a work item.
      invalidatesTags: (_result, _error, id) => [
        'OfferFiles',
        'WorkItems',
        'Students',
        { type: 'Grid', id: 'students' },
        { type: 'Grid', id: 'work-items' },
        ...fileGrids(id),
      ],
    }),

    fixOfferFileRecord: build.mutation<OfferFileRecordDto, { id: string; offerFileId: string; body: FixRecordRequest }>({
      query: ({ id, body }) => ({ url: OfferFileRoutes.record(id), method: 'PUT', body }),
      invalidatesTags: (_result, _error, { offerFileId }) => [
        { type: 'OfferFiles', id: offerFileId },
        'WorkItems',
        ...fileGrids(offerFileId),
      ],
    }),
  }),
});

export const {
  useOfferFileQuery,
  useOfferFileHistoryQuery,
  useOfferFilePublishPreviewQuery,
  useValidateOfferFileMutation,
  useReprocessOfferFileMutation,
  usePublishOfferFileMutation,
  useFixOfferFileRecordMutation,
} = offerFilesApi;

/**
 * Uploads an offer file (multipart: `file` and `termCode`). A file is not cache data, so it goes through the client
 * directly, like grid exports; the caller refreshes the grid with `offerFilesApi.util.invalidateTags`. Throws an
 * `ApiError`.
 */
export async function uploadOfferFile(file: File, termCode: string): Promise<OfferFileRowDto> {
  const form = new FormData();
  form.append('file', file);
  form.append('termCode', termCode);
  try {
    const response = await apiClient.http.post<ApiResponse<OfferFileRowDto>>(OfferFileRoutes.files, form);
    if (!response.data.data) throw new Error('The upload returned no file.');
    return response.data.data;
  } catch (error) {
    throw toThrowableApiError(error);
  }
}

/** The grid tags an upload refreshes. */
export const OFFER_FILES_GRID_TAG = { type: 'Grid' as const, id: OFFER_FILES_GRID_RESOURCE };
