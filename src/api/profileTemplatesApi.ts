import type {
  AuditEntryDto,
  FormLanguage,
  GridResult,
  PreviewCheckDto,
  PreviewCheckRequest,
  ProfileFormDto,
  ProfileQuestionAdminDto,
  ProfileSectionAdminDto,
  ProfileTemplateDetailDto,
  ProfileTemplateProblemDto,
  ProfileTemplateRowDto,
  ReasonRequest,
  SaveProfileQuestionRequest,
  SaveProfileSectionRequest,
  SaveProfileTemplateRequest,
  StudentRef,
} from '@mmf/shared';
import { baseApi } from './baseApi';
import { ProfileRoutes } from './routes';

/** Profile templates, the section library and the question bank (DHE_CONSOLE_PLAN.md section 8.3). */
/** The Profile Templates grid (`DataGrid` resource), refreshed by every change that alters a template row. */
export const TEMPLATE_GRID_RESOURCE = 'profile-templates';
const TEMPLATE_GRID = { type: 'Grid' as const, id: TEMPLATE_GRID_RESOURCE };

export const profileTemplatesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    profileTemplates: build.query<GridResult<ProfileTemplateRowDto>, void>({
      query: () => ({ url: ProfileRoutes.templates }),
      providesTags: ['ProfileTemplates'],
    }),

    profileTemplate: build.query<ProfileTemplateDetailDto, string>({
      query: (id) => ({ url: ProfileRoutes.template(id) }),
      providesTags: ['ProfileTemplates'],
    }),

    createProfileTemplate: build.mutation<ProfileTemplateDetailDto, SaveProfileTemplateRequest>({
      query: (body) => ({ url: ProfileRoutes.templates, method: 'POST', body }),
      invalidatesTags: ['ProfileTemplates', 'ProfileLibrary', TEMPLATE_GRID],
    }),

    updateProfileTemplate: build.mutation<ProfileTemplateDetailDto, { id: string; body: SaveProfileTemplateRequest }>({
      query: ({ id, body }) => ({ url: ProfileRoutes.template(id), method: 'PUT', body }),
      invalidatesTags: ['ProfileTemplates', 'ProfileLibrary', TEMPLATE_GRID],
    }),

    newProfileTemplateVersion: build.mutation<ProfileTemplateDetailDto, string>({
      query: (id) => ({ url: ProfileRoutes.templateAction(id, 'new-version'), method: 'POST' }),
      invalidatesTags: ['ProfileTemplates', 'ProfileLibrary', TEMPLATE_GRID],
    }),

    /** What would stop the template publishing (empty when it can publish). Refetched after every change. */
    profileTemplateProblems: build.query<ProfileTemplateProblemDto[], string>({
      query: (id) => ({ url: ProfileRoutes.templateAction(id, 'validate'), method: 'POST' }),
      providesTags: ['ProfileTemplates', 'ProfileLibrary'],
      keepUnusedDataFor: 0,
    }),

    profileTemplateHistory: build.query<AuditEntryDto[], string>({
      query: (id) => ({ url: ProfileRoutes.templateAction(id, 'history') }),
      providesTags: ['ProfileTemplates', 'ProfileLibrary'],
    }),

    /** The form as a person sees it, with the student's values when `studentId` is set. */
    profileTemplatePreview: build.query<ProfileFormDto, { id: string; studentId: string | null; lang: FormLanguage }>({
      query: ({ id, studentId, lang }) => ({
        url: ProfileRoutes.templateAction(id, 'preview'),
        params: { lang, ...(studentId ? { studentId } : {}) },
      }),
      providesTags: ['ProfileTemplates', 'ProfileLibrary'],
    }),

    /** The API checks the preview's values the way it checks a save, and works out the Calculations. */
    checkProfileTemplatePreview: build.mutation<PreviewCheckDto, { id: string; body: PreviewCheckRequest }>({
      query: ({ id, body }) => ({ url: ProfileRoutes.templatePreviewCheck(id), method: 'POST', body }),
    }),

    studentLookup: build.query<StudentRef[], string>({
      query: (q) => ({ url: ProfileRoutes.studentLookup, params: { q } }),
    }),

    publishProfileTemplate: build.mutation<ProfileTemplateDetailDto, { id: string; body: ReasonRequest }>({
      query: ({ id, body }) => ({ url: ProfileRoutes.templateAction(id, 'publish'), method: 'POST', body }),
      invalidatesTags: ['ProfileTemplates', 'ProfileLibrary', TEMPLATE_GRID],
    }),

    retireProfileTemplate: build.mutation<ProfileTemplateDetailDto, { id: string; body: ReasonRequest }>({
      query: ({ id, body }) => ({ url: ProfileRoutes.templateAction(id, 'retire'), method: 'POST', body }),
      invalidatesTags: ['ProfileTemplates', 'ProfileLibrary', TEMPLATE_GRID],
    }),

    profileSections: build.query<GridResult<ProfileSectionAdminDto>, void>({
      query: () => ({ url: ProfileRoutes.sections }),
      providesTags: ['ProfileLibrary'],
    }),

    createProfileSection: build.mutation<ProfileSectionAdminDto, SaveProfileSectionRequest>({
      query: (body) => ({ url: ProfileRoutes.sections, method: 'POST', body }),
      invalidatesTags: ['ProfileLibrary', 'ProfileTemplates', TEMPLATE_GRID],
    }),

    updateProfileSection: build.mutation<ProfileSectionAdminDto, { id: string; body: SaveProfileSectionRequest }>({
      query: ({ id, body }) => ({ url: ProfileRoutes.section(id), method: 'PUT', body }),
      invalidatesTags: ['ProfileLibrary', 'ProfileTemplates', TEMPLATE_GRID],
    }),

    profileQuestions: build.query<GridResult<ProfileQuestionAdminDto>, void>({
      query: () => ({ url: ProfileRoutes.questions }),
      providesTags: ['ProfileLibrary'],
    }),

    updateProfileQuestion: build.mutation<ProfileQuestionAdminDto, { id: string; body: SaveProfileQuestionRequest }>({
      query: ({ id, body }) => ({ url: ProfileRoutes.question(id), method: 'PUT', body }),
      invalidatesTags: ['ProfileLibrary', 'ProfileTemplates', TEMPLATE_GRID],
    }),

    createProfileQuestion: build.mutation<ProfileQuestionAdminDto, SaveProfileQuestionRequest>({
      query: (body) => ({ url: ProfileRoutes.questions, method: 'POST', body }),
      invalidatesTags: ['ProfileLibrary'],
    }),
  }),
});

export const {
  useProfileTemplatesQuery,
  useProfileTemplateQuery,
  useCreateProfileTemplateMutation,
  useUpdateProfileTemplateMutation,
  useNewProfileTemplateVersionMutation,
  useProfileTemplateProblemsQuery,
  usePublishProfileTemplateMutation,
  useRetireProfileTemplateMutation,
  useProfileSectionsQuery,
  useCreateProfileSectionMutation,
  useUpdateProfileSectionMutation,
  useProfileQuestionsQuery,
  useCreateProfileQuestionMutation,
  useUpdateProfileQuestionMutation,
  useProfileTemplateHistoryQuery,
  useProfileTemplatePreviewQuery,
  useCheckProfileTemplatePreviewMutation,
  useStudentLookupQuery,
} = profileTemplatesApi;
