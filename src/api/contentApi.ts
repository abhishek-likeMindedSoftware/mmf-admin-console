import type {
  ContentCodeDto,
  ContentDetailDto,
  ContentPreviewDto,
  ContentPreviewRequest,
  ContentType,
  CreateContentRequest,
  SeedSystemContentResultDto,
  TranslateContentRequest,
  UpdateContentRequest,
} from '@mmf/shared';
import { baseApi } from './baseApi';
import { ContentRoutes } from './routes';

/** The grid of a content type (`DataGrid` resource), refreshed by every change to that type. */
export const contentResource = (type: ContentType) => ContentRoutes.resource(type);
const gridTag = (type: ContentType) => ({ type: 'Grid' as const, id: contentResource(type) });

interface ItemArgs {
  type: ContentType;
  id: string;
}

/** Content blocks, acknowledgments, consents and email templates (DHE_CONSOLE_PLAN.md section 8.3); the grids use `DataGrid`. */
export const contentApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    contentItem: build.query<ContentDetailDto, ItemArgs>({
      query: ({ type, id }) => ({ url: ContentRoutes.item(type, id) }),
      providesTags: (_result, _error, { id }) => [{ type: 'Content', id }],
    }),

    updateContent: build.mutation<ContentDetailDto, ItemArgs & { body: UpdateContentRequest }>({
      query: ({ type, id, body }) => ({ url: ContentRoutes.item(type, id), method: 'PUT', body }),
      invalidatesTags: (_result, _error, { type, id }) => [{ type: 'Content', id }, gridTag(type)],
    }),

    /** A new acknowledgment or email template as a version 1 draft; it shows in the grid at once. */
    createContent: build.mutation<ContentDetailDto, { type: ContentType; body: CreateContentRequest }>({
      query: ({ type, body }) => ({ url: ContentRoutes.create(type), method: 'POST', body }),
      invalidatesTags: (_result, _error, { type }) => ['Content', gridTag(type)],
    }),

    /** The system codes of a type and the languages each has; refetched after any change to the type. */
    contentCodes: build.query<ContentCodeDto[], ContentType>({
      query: (type) => ({ url: ContentRoutes.codes(type) }),
      providesTags: ['Content'],
    }),

    /** Takes the live version out of use; every cached version of the type is refetched. */
    retireContent: build.mutation<ContentDetailDto, ItemArgs>({
      query: ({ type, id }) => ({ url: ContentRoutes.itemAction(type, id, 'retire'), method: 'POST' }),
      invalidatesTags: (_result, _error, { type }) => ['Content', gridTag(type)],
    }),

    /** A new draft copied from this version: every version of the item shows the new draft in its actions. */
    newContentVersion: build.mutation<ContentDetailDto, ItemArgs>({
      query: ({ type, id }) => ({ url: ContentRoutes.itemAction(type, id, 'new-version'), method: 'POST' }),
      invalidatesTags: (_result, _error, { type }) => ['Content', gridTag(type)],
    }),

    /** Publishing retires the previous version, so every cached version of the type is refetched. */
    publishContent: build.mutation<ContentDetailDto, ItemArgs>({
      query: ({ type, id }) => ({ url: ContentRoutes.itemAction(type, id, 'publish'), method: 'POST' }),
      invalidatesTags: (_result, _error, { type }) => ['Content', gridTag(type)],
    }),

    translateContent: build.mutation<ContentDetailDto, ItemArgs & { body: TranslateContentRequest }>({
      query: ({ type, id, body }) => ({ url: ContentRoutes.itemAction(type, id, 'translate'), method: 'POST', body }),
      invalidatesTags: (_result, _error, { type }) => ['Content', gridTag(type)],
    }),

    /** Adds the system content the database does not have yet; every content grid and code list is refetched. */
    seedMissingContent: build.mutation<SeedSystemContentResultDto, void>({
      query: () => ({ url: ContentRoutes.seedMissing, method: 'POST' }),
      invalidatesTags: ['Content', 'Grid'],
    }),

    /** Unsaved text rendered with Maya's data; the same text is not sent twice. */
    contentPreview: build.query<ContentPreviewDto, ContentPreviewRequest>({
      query: (body) => ({ url: ContentRoutes.preview, method: 'POST', body }),
      keepUnusedDataFor: 30,
    }),
  }),
});

export const {
  useContentItemQuery,
  useUpdateContentMutation,
  useCreateContentMutation,
  useContentCodesQuery,
  useRetireContentMutation,
  useNewContentVersionMutation,
  usePublishContentMutation,
  useTranslateContentMutation,
  useSeedMissingContentMutation,
  useContentPreviewQuery,
} = contentApi;
