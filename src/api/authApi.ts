import {
  type ChangePasswordRequest,
  type ConsoleLoginResponse,
  type ConsoleMeDto,
  type ConsolePersonaDto,
  type ConsolePersonaKey,
  type ForgotPasswordRequest,
  type LoginRequest,
  type ResetPasswordRequest,
  tokenStore,
} from '@mmf/shared';
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import { sessionEnded, sessionStarted, userUpdated } from '@/auth/sessionSlice';
import { baseApi } from './baseApi';
import { AuthRoutes } from './routes';

type Dispatch = ThunkDispatch<unknown, unknown, UnknownAction>;

/** Keeps the token in memory and the user in the store (DHE_CONSOLE_PLAN.md section 7.1). */
function startSession(dispatch: Dispatch, session: ConsoleLoginResponse) {
  tokenStore.set(session.accessToken);
  dispatch(sessionStarted(session.user));
}

async function startSessionOnSuccess(dispatch: Dispatch, queryFulfilled: Promise<{ data: ConsoleLoginResponse }>) {
  try {
    const { data } = await queryFulfilled;
    startSession(dispatch, data);
  } catch {
    // The page shows the error from the mutation result.
  }
}

// Public auth calls answer 401 for a wrong password or an ended session: that is an answer, not a reason to refresh.
const PUBLIC = { skipAuthRefresh: true } as const;

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    signIn: build.mutation<ConsoleLoginResponse, LoginRequest>({
      query: (body) => ({ url: AuthRoutes.login, method: 'POST', body, ...PUBLIC }),
      onQueryStarted: (_arg, { dispatch, queryFulfilled }) => startSessionOnSuccess(dispatch, queryFulfilled),
    }),

    demoPersonas: build.query<ConsolePersonaDto[], void>({
      query: () => ({ url: AuthRoutes.demoPersonas, params: { app: 'console' }, ...PUBLIC }),
      providesTags: ['Personas'],
    }),

    demoSignIn: build.mutation<ConsoleLoginResponse, ConsolePersonaKey>({
      query: (key) => ({ url: AuthRoutes.demoSignIn(key), method: 'POST', ...PUBLIC }),
      onQueryStarted: (_arg, { dispatch, queryFulfilled }) => startSessionOnSuccess(dispatch, queryFulfilled),
    }),

    signOut: build.mutation<null, void>({
      query: () => ({ url: AuthRoutes.logout, method: 'POST', body: { app: 'console' } }),
      // Signed out locally even when the call fails (for example, the session had already ended on the server).
      onQueryStarted: async (_arg, { dispatch, queryFulfilled }) => {
        try {
          await queryFulfilled;
        } catch {
          // Nothing to tell the user: they asked to leave and they have.
        } finally {
          dispatch(sessionEnded('signedOut'));
        }
      },
    }),

    consoleMe: build.query<ConsoleMeDto, void>({
      query: () => ({ url: AuthRoutes.me }),
      providesTags: ['Me'],
    }),

    changePassword: build.mutation<null, ChangePasswordRequest>({
      // Changes the password, then reads the user again so mustChangePassword clears before the call resolves
      // (whatever the change-password response holds), so the page can leave the forced change straight away.
      queryFn: async (body, { dispatch }, _extra, baseQuery) => {
        const changed = await baseQuery({ url: AuthRoutes.changePassword, method: 'POST', body });
        if (changed.error) return { error: changed.error };
        const me = await baseQuery({ url: AuthRoutes.me });
        if (me.error) return { error: me.error };
        dispatch(userUpdated(me.data as ConsoleMeDto));
        return { data: null };
      },
    }),

    forgotPassword: build.mutation<null, ForgotPasswordRequest>({
      query: (body) => ({ url: AuthRoutes.forgotPassword, method: 'POST', body, ...PUBLIC }),
    }),

    resetPassword: build.mutation<null, ResetPasswordRequest>({
      query: (body) => ({ url: AuthRoutes.resetPassword, method: 'POST', body, ...PUBLIC }),
    }),
  }),
});

export const {
  useSignInMutation,
  useDemoPersonasQuery,
  useDemoSignInMutation,
  useSignOutMutation,
  useChangePasswordMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
} = authApi;
