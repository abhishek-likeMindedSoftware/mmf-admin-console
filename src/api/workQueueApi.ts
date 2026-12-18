import type {
  AssignWorkItemsRequest,
  ConfirmationSentDto,
  ImpersonationStartDto,
  LinkStudentRequest,
  PreviewTokenDto,
  ReasonRequest,
  ResolveWorkItemRequest,
  Student360Dto,
  StudentLinkingTabDto,
  WorkItemCountsDto,
  WorkItemDetailDto,
  WorkItemRowDto,
} from '@mmf/shared';
import { baseApi } from './baseApi';
import { WorkQueueRoutes } from './routes';

/** The Work Queue grid (`DataGrid` resource). */
export const WORK_ITEMS_GRID_RESOURCE = 'work-items';
const WORK_ITEMS_GRID = { type: 'Grid' as const, id: WORK_ITEMS_GRID_RESOURCE };
const STUDENTS_GRID = { type: 'Grid' as const, id: 'students' };

/** Every change a linking action makes: the record, its work items and both grids. */
const LINKING_CHANGED = ['Students', 'WorkItems', WORK_ITEMS_GRID, STUDENTS_GRID] as const;

/** The Work Queue, and the staff linking actions on a student record (DHE_CONSOLE_PLAN.md section 8.3). */
export const workQueueApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    workItemCounts: build.query<WorkItemCountsDto, void>({
      query: () => ({ url: WorkQueueRoutes.counts }),
      providesTags: ['WorkItems'],
    }),

    workItem: build.query<WorkItemDetailDto, string>({
      query: (id) => ({ url: WorkQueueRoutes.item(id) }),
      providesTags: ['WorkItems'],
    }),

    assignWorkItems: build.mutation<WorkItemRowDto[], AssignWorkItemsRequest>({
      query: (body) => ({ url: WorkQueueRoutes.assign, method: 'POST', body }),
      invalidatesTags: ['WorkItems', WORK_ITEMS_GRID],
    }),

    resolveWorkItem: build.mutation<WorkItemDetailDto, { id: string; body: ResolveWorkItemRequest }>({
      query: ({ id, body }) => ({ url: WorkQueueRoutes.resolve(id), method: 'POST', body }),
      invalidatesTags: ['WorkItems', WORK_ITEMS_GRID],
    }),

    student360: build.query<Student360Dto, string>({
      query: (id) => ({ url: WorkQueueRoutes.student(id) }),
      providesTags: ['Students'],
    }),

    studentLinking: build.query<StudentLinkingTabDto, string>({
      query: (id) => ({ url: WorkQueueRoutes.studentAction(id, 'linking') }),
      providesTags: ['Students'],
    }),

    unlockStudent: build.mutation<Student360Dto, { id: string; body: ReasonRequest }>({
      query: ({ id, body }) => ({ url: WorkQueueRoutes.studentAction(id, 'unlock'), method: 'POST', body }),
      invalidatesTags: [...LINKING_CHANGED],
    }),

    linkStudent: build.mutation<Student360Dto, { id: string; body: LinkStudentRequest }>({
      query: ({ id, body }) => ({ url: WorkQueueRoutes.studentAction(id, 'link'), method: 'POST', body }),
      invalidatesTags: [...LINKING_CHANGED],
    }),

    unlinkStudent: build.mutation<Student360Dto, { id: string; body: ReasonRequest }>({
      query: ({ id, body }) => ({ url: WorkQueueRoutes.studentAction(id, 'unlink'), method: 'POST', body }),
      invalidatesTags: [...LINKING_CHANGED],
    }),

    /** Sends the claim confirmation email again; the History tab gains the audit row. */
    resendConfirmation: build.mutation<ConfirmationSentDto, { id: string; body: ReasonRequest }>({
      query: ({ id, body }) => ({ url: WorkQueueRoutes.studentAction(id, 'resend-confirmation'), method: 'POST', body }),
      invalidatesTags: ['Students'],
    }),

    /** A five-minute, read-only portal token ("View as student"); the History tab gains the audit row. */
    previewToken: build.mutation<PreviewTokenDto, string>({
      query: (id) => ({ url: WorkQueueRoutes.studentAction(id, 'preview-token'), method: 'POST' }),
      invalidatesTags: ['Students'],
    }),

    /** "Impersonate": the portal address that signs in as the student; the History tab gains the audit row. */
    impersonate: build.mutation<ImpersonationStartDto, string>({
      query: (id) => ({ url: WorkQueueRoutes.studentAction(id, 'impersonation'), method: 'POST' }),
      invalidatesTags: ['Students'],
    }),
  }),
});

export const {
  useWorkItemCountsQuery,
  useWorkItemQuery,
  useAssignWorkItemsMutation,
  useResolveWorkItemMutation,
  useStudent360Query,
  useStudentLinkingQuery,
  useUnlockStudentMutation,
  useResendConfirmationMutation,
  usePreviewTokenMutation,
  useImpersonateMutation,
  useLinkStudentMutation,
  useUnlinkStudentMutation,
} = workQueueApi;
