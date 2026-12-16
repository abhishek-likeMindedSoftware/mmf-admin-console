import { baseApi } from './baseApi';
import { type SkippedItem, uploadSpreadsheet } from './importApi';

export type { SkippedItem };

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
      // The Notification Log tab and the invitation status on the student's record change.
      invalidatesTags: ['Students'],
    }),
  }),
});

export const { useSendInvitationsMutation } = invitationsApi;

/** Uploads the contact file. Throws an `ApiError`. */
export const importContacts = (file: File): Promise<ImportContactsResult> =>
  uploadSpreadsheet<ImportContactsResult>('/console/students/contacts/import', file);
