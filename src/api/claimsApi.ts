import type { ConsoleClaimDetailDto, WithdrawOnBehalfRequest } from '@mmf/shared';
import { baseApi } from './baseApi';
import { ClaimRoutes } from './routes';

/** The Claims grid (`DataGrid` resource). */
export const CLAIMS_GRID_RESOURCE = 'claims';

export const claimsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    consoleClaim: build.query<ConsoleClaimDetailDto, string>({
      query: (claimNumber) => ({ url: ClaimRoutes.claim(claimNumber) }),
      providesTags: (_result, _error, claimNumber) => [{ type: 'Claims', id: claimNumber }],
    }),

    /** The claim's own college confirms it has the claim: the student's tracker moves to "Received by college". */
    acknowledgeClaim: build.mutation<ConsoleClaimDetailDto, string>({
      query: (claimNumber) => ({ url: ClaimRoutes.acknowledge(claimNumber), method: 'POST' }),
      invalidatesTags: (_result, _error, claimNumber) => [
        { type: 'Claims', id: claimNumber },
        { type: 'Grid', id: CLAIMS_GRID_RESOURCE },
        { type: 'Grid', id: 'students' },
      ],
    }),

    /** A Program Administrator withdraws the claim for the student: the claim, the student's record and both grids change. */
    withdrawClaim: build.mutation<ConsoleClaimDetailDto, { claimNumber: string; body: WithdrawOnBehalfRequest }>({
      query: ({ claimNumber, body }) => ({ url: ClaimRoutes.withdraw(claimNumber), method: 'POST', body }),
      invalidatesTags: (_result, _error, { claimNumber }) => [
        { type: 'Claims', id: claimNumber },
        'Students',
        'Offers',
        { type: 'Grid', id: CLAIMS_GRID_RESOURCE },
        { type: 'Grid', id: 'students' },
      ],
    }),
  }),
});

export const { useConsoleClaimQuery, useAcknowledgeClaimMutation, useWithdrawClaimMutation } = claimsApi;
