import { type ApiResponse, type DocumentTemplateDto, type MergeFieldsDto, toThrowableApiError } from '@mmf/shared';
import { baseApi } from './baseApi';
import { apiClient } from './client';
import { type FetchedFileSource, fetchFileSource, openStoredFile } from './fileDownload';
import { DocumentTemplateRoutes } from './routes';

const LIST_TAG = { type: 'DocumentTemplates' as const, id: 'LIST' };

/** DOCX document templates: the list, the allowed placeholders and publish (DHE_CONSOLE_PLAN.md section 8.3). */
export const documentTemplatesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    documentTemplates: build.query<DocumentTemplateDto[], void>({
      query: () => ({ url: DocumentTemplateRoutes.templates }),
      providesTags: [LIST_TAG],
    }),

    /** The placeholder lists only change with a release; Maya's values with her data. */
    documentMergeFields: build.query<MergeFieldsDto[], void>({
      query: () => ({ url: DocumentTemplateRoutes.mergeFields }),
    }),

    publishDocumentTemplate: build.mutation<DocumentTemplateDto, string>({
      query: (id) => ({ url: DocumentTemplateRoutes.publish(id), method: 'POST' }),
      // Publishing retires the previous version of the same code and language.
      invalidatesTags: [LIST_TAG],
    }),
  }),
});

export const { useDocumentTemplatesQuery, useDocumentMergeFieldsQuery, usePublishDocumentTemplateMutation } = documentTemplatesApi;

export interface DocumentTemplateUpload {
  file: File;
  code: string;
  language: string;
  title: string;
}

/**
 * Uploads a DOCX as the Draft of its code and language (multipart: `file`, `code`, `language`, `title`). A file is not cache
 * data, so it goes through the client directly; the list is refreshed here. Throws an `ApiError`.
 */
export async function uploadDocumentTemplate(
  upload: DocumentTemplateUpload,
  refresh: () => void,
): Promise<DocumentTemplateDto> {
  const form = new FormData();
  form.append('file', upload.file);
  form.append('code', upload.code);
  form.append('language', upload.language);
  form.append('title', upload.title);
  try {
    const response = await apiClient.http.post<ApiResponse<DocumentTemplateDto>>(DocumentTemplateRoutes.templates, form);
    if (!response.data.data) throw new Error('The upload returned no template.');
    refresh();
    return response.data.data;
  } catch (error) {
    throw toThrowableApiError(error);
  }
}

/** The list tag an upload refreshes: `dispatch(documentTemplatesApi.util.invalidateTags(DOCUMENT_TEMPLATES_TAGS))`. */
export const DOCUMENT_TEMPLATES_TAGS = [LIST_TAG];

/** Downloads the DOCX of a version with its stored file name. Throws an `ApiError`. */
export async function downloadDocumentTemplate(template: DocumentTemplateDto): Promise<void> {
  try {
    await openStoredFile(DocumentTemplateRoutes.fileLink(template.id), DocumentTemplateRoutes.file(template.id), template.fileName);
  } catch (error) {
    throw toThrowableApiError(error);
  }
}

/** Fetches the PDF preview of a version (filled with Maya's data) for the pop-up frame. Throws an `ApiError`. */
export async function previewDocumentTemplate(template: DocumentTemplateDto): Promise<FetchedFileSource> {
  try {
    return await fetchFileSource(DocumentTemplateRoutes.preview(template.id), `${template.code}-preview.pdf`);
  } catch (error) {
    throw toThrowableApiError(error);
  }
}
