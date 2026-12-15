import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { AppProviders } from '@/app/AppProviders';
import { appRoutes } from '@/app/routes';
import { createAppStore } from '@/app/store';
import { db } from '@/mocks/db';
import { mockSession } from '@/mocks/session';

/** Renders the whole console (real routes, store and mock API) at `path`. */
export function renderApp(path = '/') {
  const store = createAppStore();
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  const user = userEvent.setup();
  const view = render(
    <AppProviders store={store}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { ...view, store, router, user };
}

/** Starts the app already signed in as a fixture user, the way a refresh cookie would. */
export function signedInAs(email: string): void {
  const account = db().users.find((candidate) => candidate.email === email);
  if (!account) throw new Error(`No fixture user ${email}`);
  mockSession.set(account.userId);
}
