import { setupWorker } from 'msw/browser';
import { env } from '@/config/env';
import { handlers } from './handlers';

/** Starts the mock API before the app renders (section 9.1). A call to an API route with no handler is an error. */
export async function startMockApi(): Promise<void> {
  const worker = setupWorker(...handlers);
  await worker.start({
    quiet: true,
    onUnhandledRequest(request, print) {
      if (request.url.startsWith(env.apiBaseUrl)) print.error();
    },
  });
}
