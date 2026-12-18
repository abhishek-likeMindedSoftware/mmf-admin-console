import type {
  AuditEntryDto,
  ConsoleClaimRowDto,
  ConsoleGuardianAccessDto,
  ConsoleThreadDto,
  CorrectionDto,
  CreateStudentRequest,
  NotificationLogDetailDto,
  NotificationLogEntryDto,
  Paged,
  ReasonRequest,
  Student360Dto,
  StudentTasksDocumentsTabDto,
  StudentProfileTabDto,
  UpdateStudentContactRequest,
  UpdateStudentRecordRequest,
} from '@mmf/shared';
import { baseApi } from './baseApi';
import { StudentRoutes } from './routes';

/** The Offers tab of Student 360 (`DataGrid` resource). */
export const studentOffersResource = (id: string) => `students/${encodeURIComponent(id)}/offers`;

const STUDENTS_GRID = { type: 'Grid' as const, id: 'students' };

/** The Student 360 tabs, Edit contact and Edit record (DHE_CONSOLE_PLAN.md section 8.3). The header and linking are in workQueueApi. */
export const studentsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    studentProfile: build.query<StudentProfileTabDto, string>({
      query: (id) => ({ url: StudentRoutes.tab(id, 'profile') }),
      providesTags: ['Students'],
    }),

    studentClaims: build.query<ConsoleClaimRowDto[], string>({
      query: (id) => ({ url: StudentRoutes.tab(id, 'claims') }),
      providesTags: ['Students'],
    }),

    studentGuardians: build.query<ConsoleGuardianAccessDto[], string>({
      query: (id) => ({ url: StudentRoutes.tab(id, 'guardians') }),
      providesTags: ['Students'],
    }),

    studentCorrections: build.query<CorrectionDto[], string>({
      query: (id) => ({ url: StudentRoutes.tab(id, 'corrections') }),
      providesTags: ['Students', 'Corrections'],
    }),

    studentTasksDocuments: build.query<StudentTasksDocumentsTabDto, string>({
      query: (id) => ({ url: StudentRoutes.tab(id, 'tasks-documents') }),
      providesTags: ['Students', 'DocumentRequests'],
    }),

    studentMessages: build.query<ConsoleThreadDto[], string>({
      query: (id) => ({ url: StudentRoutes.tab(id, 'messages') }),
      providesTags: ['Students', 'Threads'],
    }),

    studentHistory: build.query<Paged<AuditEntryDto>, { id: string; page: number }>({
      query: ({ id, page }) => ({ url: StudentRoutes.tab(id, 'history'), params: { page } }),
      providesTags: ['Students'],
    }),

    studentNotificationLog: build.query<Paged<NotificationLogEntryDto>, { id: string; page: number }>({
      query: ({ id, page }) => ({ url: StudentRoutes.tab(id, 'notification-log'), params: { page } }),
      providesTags: ['Students'],
    }),

    studentNotificationLogEntry: build.query<NotificationLogDetailDto, { id: string; logId: string }>({
      query: ({ id, logId }) => ({ url: StudentRoutes.notificationLogEntry(id, logId) }),
    }),

    createStudent: build.mutation<Student360Dto, CreateStudentRequest>({
      query: (body) => ({ url: StudentRoutes.root, method: 'POST', body }),
      invalidatesTags: ['Students', STUDENTS_GRID],
    }),

    deleteStudent: build.mutation<null, { id: string; body: ReasonRequest }>({
      query: ({ id, body }) => ({ url: StudentRoutes.student(id), method: 'DELETE', body }),
      invalidatesTags: ['Students', 'Offers', STUDENTS_GRID, { type: 'Grid', id: 'offers' }],
    }),

    updateStudentContact: build.mutation<StudentProfileTabDto, { id: string; body: UpdateStudentContactRequest }>({
      query: ({ id, body }) => ({ url: StudentRoutes.tab(id, 'contact'), method: 'PUT', body }),
      invalidatesTags: ['Students', STUDENTS_GRID],
    }),

    /** Names, school and address changes show in the header, the grid and the offers and claims that name the student. */
    updateStudentRecord: build.mutation<StudentProfileTabDto, { id: string; body: UpdateStudentRecordRequest }>({
      query: ({ id, body }) => ({ url: StudentRoutes.tab(id, 'record'), method: 'PUT', body }),
      invalidatesTags: ['Students', 'Offers', STUDENTS_GRID, { type: 'Grid', id: 'offers' }],
    }),
  }),
});

export const {
  useStudentProfileQuery,
  useStudentClaimsQuery,
  useStudentGuardiansQuery,
  useStudentCorrectionsQuery,
  useStudentTasksDocumentsQuery,
  useStudentMessagesQuery,
  useStudentHistoryQuery,
  useStudentNotificationLogQuery,
  useStudentNotificationLogEntryQuery,
  useCreateStudentMutation,
  useDeleteStudentMutation,
  useUpdateStudentContactMutation,
  useUpdateStudentRecordMutation,
} = studentsApi;
