import type {
  AuditEntryDto,
  ConsoleClaimRowDto,
  ConsoleGuardianAccessDto,
  Paged,
  StudentProfileTabDto,
  UpdateStudentContactRequest,
} from '@mmf/shared';
import { baseApi } from './baseApi';
import { StudentRoutes } from './routes';

/** The Offers tab of Student 360 (`DataGrid` resource). */
export const studentOffersResource = (id: string) => `students/${encodeURIComponent(id)}/offers`;

const STUDENTS_GRID = { type: 'Grid' as const, id: 'students' };

/** The Student 360 tabs and Edit contact (DHE_CONSOLE_PLAN.md section 8.3). The header and linking are in workQueueApi. */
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

    studentHistory: build.query<Paged<AuditEntryDto>, { id: string; page: number }>({
      query: ({ id, page }) => ({ url: StudentRoutes.tab(id, 'history'), params: { page } }),
      providesTags: ['Students'],
    }),

    updateStudentContact: build.mutation<StudentProfileTabDto, { id: string; body: UpdateStudentContactRequest }>({
      query: ({ id, body }) => ({ url: StudentRoutes.tab(id, 'contact'), method: 'PUT', body }),
      invalidatesTags: ['Students', STUDENTS_GRID],
    }),
  }),
});

export const {
  useStudentProfileQuery,
  useStudentClaimsQuery,
  useStudentGuardiansQuery,
  useStudentHistoryQuery,
  useUpdateStudentContactMutation,
} = studentsApi;
