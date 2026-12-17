import * as jestDomMatchers from '@testing-library/jest-dom/matchers';
import { cleanup, configure } from '@testing-library/react';
import { tokenStore } from '@mmf/shared';
import { resetDb } from '@/mocks/db';
import { server } from './server';

// Registered here, on this file's own `expect`. The package's `jest-dom/vitest` entry imports vitest separately and
// sometimes extended a different `expect` instance, so the matchers went missing in whole runs.
expect.extend(jestDomMatchers);

// jsdom has no scrolling; the router's ScrollRestoration calls this on every navigation.
window.scrollTo = () => undefined;
// jsdom has no scrollIntoView either; the message thread scrolls to its latest message.
Element.prototype.scrollIntoView = () => undefined;

// Lazy pages and panels load on first use; under a full parallel run that can take longer than the 1 second default.
configure({ asyncUtilTimeout: 5000 });

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  resetDb();
  tokenStore.clear();
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
});

afterAll(() => server.close());
