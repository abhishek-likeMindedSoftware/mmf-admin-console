import type { CorrectionDto, ResolveCorrectionRequest } from '@mmf/shared';
import { baseApi } from './baseApi';
import { CorrectionRoutes } from './routes';

/** The Profile corrections grid (`DataGrid` resource). */
export const CORRECTIONS_GRID_RESOURCE = 'corrections';
const CORRECTIONS_GRID = { type: 'Grid' as const, id: CORRECTIONS_GRID_RESOURCE };
const WORK_ITEMS_GRID = { type: 'Grid' as const, id: 'work-items' };
const STUDENTS_GRID = { type: 'Grid' as const, id: 'students' };

/** Approve or reject changes the request, the student's record and its work item. */
const RESOLVED = ['Corrections', 'Students', 'WorkItems', CORRECTIONS_GRID, WORK_ITEMS_GRID, STUDENTS_GRID] as const;

/** Profile corrections (DHE_CONSOLE_PLAN.md section 8.3). The grid itself goes through `DataGrid`. */
export const correctionsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    approveCorrection: build.mutation<CorrectionDto, { id: string; body: ResolveCorrectionRequest }>({
      query: ({ id, body }) => ({ url: CorrectionRoutes.approve(id), method: 'POST', body }),
      invalidatesTags: [...RESOLVED],
    }),

    rejectCorrection: build.mutation<CorrectionDto, { id: string; body: ResolveCorrectionRequest }>({
      query: ({ id, body }) => ({ url: CorrectionRoutes.reject(id), method: 'POST', body }),
      invalidatesTags: [...RESOLVED],
    }),
  }),
});

export const { useApproveCorrectionMutation, useRejectCorrectionMutation } = correctionsApi;
