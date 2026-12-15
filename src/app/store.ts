import { combineSlices, configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { tokenStore } from '@mmf/shared';
import { baseApi } from '@/api/baseApi';
import { configureSessionHandlers } from '@/api/client';
import { sessionEnded, sessionSlice, sessionStarted } from '@/auth/sessionSlice';

const rootReducer = combineSlices(sessionSlice, baseApi);

export type RootState = ReturnType<typeof rootReducer>;

/** A fresh store (one for the app, one per test). Wires the HTTP client's session events to the session slice. */
export function createAppStore(preloadedState?: Partial<RootState>) {
  const listener = createListenerMiddleware();

  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefault) => getDefault().prepend(listener.middleware).concat(baseApi.middleware),
  });

  // When a session ends for any reason, forget the token and every cached response of the previous user.
  listener.startListening({
    actionCreator: sessionEnded,
    effect: (_action, api) => {
      tokenStore.clear();
      api.dispatch(baseApi.util.resetApiState());
    },
  });

  configureSessionHandlers({
    onRefreshed: (session) => store.dispatch(sessionStarted(session.user)),
    // Once only: several calls can fail together, and each sessionEnded resets the cache (which refetches what is open).
    onEnded: () => {
      if (store.getState().session.status === 'authenticated') store.dispatch(sessionEnded('expired'));
    },
  });

  return store;
}

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
