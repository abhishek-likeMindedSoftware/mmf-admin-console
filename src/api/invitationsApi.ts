import { type ApiResponse, toApiError } from '@mmf/shared';
import { baseApi } from './baseApi';
import { apiClient } from './client';

export interface SkippedItem {
  name: string;
  reason: string;
}

export interface SendInvitationsResult {
  sent: number;
  skipped: SkippedItem[];
}

export interface ImportContactsResult {
  updated: number;
  skipped: SkippedItem[];
}

/** The most students one send takes (the API refuses more). */
export const MAX_INVITATIONS = 100;

export const invitationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    sendInvitations: build.mutation<SendInvitationsResult, string[]>({
      query: (studentIds) => ({ url: '/console/students/link-invitations', method: 'POST', body: { studentIds } }),
    }),
  }),
});

export const { useSendInvitationsMutation } = invitationsApi;

/** Uploads the contact file (multipart, so it goes through the client directly). Throws an `ApiError`. */
export async function importContacts(file: File): Promise<ImportContactsResult> {
  const form = new FormData();
  form.append('file', file);
  try {
    const response = await apiClient.http.post<ApiResponse<ImportContactsResult>>('/console/students/contacts/import', form);
    if (!response.data.data) throw new Error('The import returned no result.');
    return response.data.data;
  } catch (error) {
    throw toApiError(error);
  }
}
