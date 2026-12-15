import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ConsoleMeDto } from '@mmf/shared';
import { apiClient } from '@/api/client';

/** `unknown` until the startup refresh answers; the router renders only after that. */
export type SessionStatus = 'unknown' | 'authenticated' | 'anonymous';

/** Why the last session ended: the login page explains an expired session. */
export type SessionEndReason = 'signedOut' | 'expired';

export interface SessionState {
  status: SessionStatus;
  user: ConsoleMeDto | null;
  endedBecause: SessionEndReason | null;
}

const NO_PERMISSIONS: readonly string[] = [];

const initialState: SessionState = { status: 'unknown', user: null, endedBecause: null };

/** On app start: one refresh with the HttpOnly cookie (DHE_CONSOLE_PLAN.md section 7.1). */
export const restoreSession = createAsyncThunk('session/restore', () => apiClient.refreshOnce());

export const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    sessionStarted(state, action: PayloadAction<ConsoleMeDto>) {
      state.status = 'authenticated';
      state.user = action.payload;
      state.endedBecause = null;
    },
    userUpdated(state, action: PayloadAction<ConsoleMeDto>) {
      state.user = action.payload;
    },
    sessionEnded(state, action: PayloadAction<SessionEndReason>) {
      state.status = 'anonymous';
      state.user = null;
      state.endedBecause = action.payload;
    },
  },
  extraReducers: (builder) => {
    // A successful refresh starts the session through the client's handler; only the "no session" answer lands here.
    builder.addCase(restoreSession.fulfilled, (state, action) => {
      if (!action.payload && state.status === 'unknown') state.status = 'anonymous';
    });
    builder.addCase(restoreSession.rejected, (state) => {
      if (state.status === 'unknown') state.status = 'anonymous';
    });
  },
  selectors: {
    selectSession: (state) => state,
    selectUser: (state) => state.user,
    selectPermissions: (state): readonly string[] => state.user?.permissions ?? NO_PERMISSIONS,
  },
});

export const { sessionStarted, userUpdated, sessionEnded } = sessionSlice.actions;
export const { selectSession, selectUser, selectPermissions } = sessionSlice.selectors;
