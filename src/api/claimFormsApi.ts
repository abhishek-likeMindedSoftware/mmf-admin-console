import type { AuditEntryDto, ReasonRequest } from '@mmf/shared';
import { baseApi } from './baseApi';

/** "Our claim questions": the form a college asks when a student claims a spot (decisions D-02 and D-07). */
export type ClaimFieldType = 'ShortText' | 'LongText' | 'YesNo' | 'SingleChoice' | 'MultiChoice' | 'Number' | 'Date' | 'Email' | 'Phone' | 'Toggle';

export interface ClaimFormQuestion {
  questionId: string;
  questionKey: string;
  sectionTitle: string;
  label: string;
  helpText: string | null;
  fieldType: string;
  choiceCategory: string | null;
  isRequired: boolean;
  isActive: boolean;
  includeInDelivery: boolean;
  /** A global question every college uses. Changing its wording gives the college its own copy. */
  isShared: boolean;
  hasShowRule: boolean;
  sortOrder: number;
}

export interface ClaimFormVersion {
  templateId: string;
  code: string;
  version: number;
  status: 'Draft' | 'Published' | 'Retired';
  publishedAt: string | null;
  publishedBy: string | null;
  questions: ClaimFormQuestion[];
}

export interface ClaimForm {
  institutionId: string;
  institutionName: string;
  usesStandardForm: boolean;
  published: ClaimFormVersion | null;
  draft: ClaimFormVersion | null;
  canEdit: boolean;
}

export interface ClaimFormSummary {
  institutionId: string;
  name: string;
  shortName: string;
  usesStandardForm: boolean;
  hasDraft: boolean;
  version: number;
}

export interface SaveClaimQuestion {
  label: string;
  helpText?: string | null;
  fieldType?: ClaimFieldType;
  choiceCategory?: string | null;
  isRequired: boolean;
  includeInDelivery: boolean;
  isActive: boolean;
  baseVersion?: number | null;
  note?: string | null;
}

/** The id the API uses for the DHE standard form itself, the one every college without its own form uses. */
export const STANDARD_CLAIM_FORM_ID = '00000000-0000-0000-0000-000000000000';

const base = (institutionId: string) => `/console/claim-forms/${encodeURIComponent(institutionId)}`;

export const claimFormsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    claimForms: build.query<ClaimFormSummary[], void>({
      query: () => ({ url: '/console/claim-forms' }),
      providesTags: ['ClaimForms'],
    }),
    claimForm: build.query<ClaimForm, string>({
      query: (institutionId) => ({ url: base(institutionId) }),
      providesTags: ['ClaimForms'],
    }),
    claimFormHistory: build.query<AuditEntryDto[], string>({
      query: (institutionId) => ({ url: `${base(institutionId)}/history` }),
      providesTags: ['ClaimForms'],
    }),
    customizeClaimForm: build.mutation<ClaimForm, string>({
      query: (institutionId) => ({ url: `${base(institutionId)}/customize`, method: 'POST' }),
      invalidatesTags: ['ClaimForms'],
    }),
    addClaimQuestion: build.mutation<ClaimForm, { institutionId: string; body: SaveClaimQuestion }>({
      query: ({ institutionId, body }) => ({ url: `${base(institutionId)}/questions`, method: 'POST', body }),
      invalidatesTags: ['ClaimForms'],
    }),
    updateClaimQuestion: build.mutation<ClaimForm, { institutionId: string; questionId: string; body: SaveClaimQuestion }>({
      query: ({ institutionId, questionId, body }) => ({ url: `${base(institutionId)}/questions/${questionId}`, method: 'PUT', body }),
      invalidatesTags: ['ClaimForms'],
    }),
    removeClaimQuestion: build.mutation<ClaimForm, { institutionId: string; questionId: string; baseVersion: number | null }>({
      query: ({ institutionId, questionId, baseVersion }) => ({
        url: `${base(institutionId)}/questions/${questionId}/remove`,
        method: 'POST',
        body: { note: null, baseVersion },
      }),
      invalidatesTags: ['ClaimForms'],
    }),
    publishClaimForm: build.mutation<ClaimForm, { institutionId: string; baseVersion: number; body: ReasonRequest }>({
      query: ({ institutionId, baseVersion, body }) => ({ url: `${base(institutionId)}/publish`, method: 'POST', params: { baseVersion }, body }),
      invalidatesTags: ['ClaimForms'],
    }),
    discardClaimDraft: build.mutation<ClaimForm, string>({
      query: (institutionId) => ({ url: `${base(institutionId)}/discard-draft`, method: 'POST' }),
      invalidatesTags: ['ClaimForms'],
    }),
    resetClaimForm: build.mutation<ClaimForm, { institutionId: string; body: ReasonRequest }>({
      query: ({ institutionId, body }) => ({ url: `${base(institutionId)}/reset`, method: 'POST', body }),
      invalidatesTags: ['ClaimForms'],
    }),
  }),
});

export const {
  useClaimFormsQuery,
  useClaimFormQuery,
  useClaimFormHistoryQuery,
  useCustomizeClaimFormMutation,
  useAddClaimQuestionMutation,
  useUpdateClaimQuestionMutation,
  useRemoveClaimQuestionMutation,
  usePublishClaimFormMutation,
  useDiscardClaimDraftMutation,
  useResetClaimFormMutation,
} = claimFormsApi;
